/**
 * Auto-update without a rebuild.
 * An update is two files: latest.json (version, checksum, what's new) and a pack with the app's screens and calculations.
 * They come from two places: an "updates" folder beside the .exe, up to three folders above it or chosen in Settings
 * (checked before the window opens), and the app's public GitHub repository (checked in the background once the app is
 * running, so a slow or missing connection never holds up the start). The newest one is installed into the app's own data
 * folder and used from the next start, or straight away if the player presses "Use it now". The Windows shell (this file,
 * main.cjs, preload.cjs, Electron itself) is never replaced this way: an update that needs a newer shell says so.
 * Safety: the pack must match its checksum, may only write inside its own version folder, and if a new version does not
 * finish loading, the previous one comes back and the failed version is not tried again.
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');

/** Where new versions are published. Only these two files are read; nothing about the player is sent. */
const ONLINE = 'https://raw.githubusercontent.com/kalt3n/golf-clash-optimizer/main/updates/';
const MAX_PACK = 60 * 1024 * 1024;

const parse = (v) => (/^\d+\.\d+\.\d+$/.test(String(v)) ? String(v).split('.').map(Number) : null);
/** >0 when a is newer than b. Anything that is not x.y.z counts as older. */
function compare(a, b) {
  const x = parse(a), y = parse(b);
  if (!x || !y) return x ? 1 : y ? -1 : 0;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}
/** Rename with a few retries: on Windows, antivirus can hold a freshly written file for a moment. */
function move(from, to) {
  for (let i = 0; ; i++) {
    try { return fs.renameSync(from, to); }
    catch (e) { if (i >= 9 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); }
  }
}
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
function writeJson(f, o) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o)); move(f + '.tmp', f); }

/** Folders to look in: beside the .exe, then up to three levels above, then the folder chosen in Settings. */
function searchDirs(exeDir, chosen) {
  const out = []; let d = path.resolve(exeDir);
  for (let i = 0; i < 4; i++) { out.push(path.join(d, 'updates')); const up = path.dirname(d); if (up === d) break; d = up; }
  if (chosen) out.push(path.resolve(chosen));
  return [...new Set(out)];
}

class Updater {
  constructor({ dataDir, bundledRoot, shellVersion, exeDir, chosenFolder }) {
    Object.assign(this, { bundledRoot, shellVersion, exeDir, chosenFolder });
    this.appDir = path.join(dataDir, 'app');
    this.recFile = path.join(this.appDir, 'current.json');
    /** Online updates are saved here first, then installed by check() like any other. */
    this.downloadDir = path.join(this.appDir, 'download');
    /** Version the open window was loaded from. It can be older than version() until the app restarts. */
    this.serving = null;
    this.last = { state: 'idle' };
  }
  rec() { const r = readJson(this.recFile) || {}; return { version: r.version || null, previous: r.previous || null, confirmed: r.confirmed !== false, bad: Array.isArray(r.bad) ? r.bad : [], notes: Array.isArray(r.notes) ? r.notes : [] }; }
  dirFor(v) { return path.join(this.appDir, v); }
  usable(v) { return !!parse(v) && compare(v, this.shellVersion) > 0 && fs.existsSync(path.join(this.dirFor(v), 'index.html')); }
  /** Version whose screens are shown: the installed update when it is newer than what the .exe carries. */
  version() { const r = this.rec(); return r.version && this.usable(r.version) ? r.version : this.shellVersion; }
  /** Call when the window (re)loads: from here on it is served from the newest installed version. */
  begin() { this.serving = this.version(); }
  root() { const v = this.serving ?? this.version(); return v === this.shellVersion ? this.bundledRoot : this.dirFor(v); }
  /** File for a request path: from the active version, else from the .exe (large files such as the text reader stay there). */
  resolve(rel) {
    for (const root of new Set([this.root(), this.bundledRoot])) {
      const f = path.resolve(root, rel);
      if (f !== root && !f.startsWith(root + path.sep)) return null;
      if (fs.existsSync(f)) return f;
    }
    return null;
  }
  /** Looks for a newer version on this computer and installs it. Never throws. */
  check() {
    try {
      const r = this.rec(), now = this.version(); let best = null; const seen = [];
      for (const dir of [...searchDirs(this.exeDir, this.chosenFolder), this.downloadDir]) {
        const m = readJson(path.join(dir, 'latest.json'));
        if (!m || !parse(m.version)) continue;
        if (dir !== this.downloadDir) seen.push(dir);
        if (compare(m.version, now) > 0 && !r.bad.includes(m.version) && (!best || compare(m.version, best.m.version) > 0)) best = { dir, m };
      }
      // Installed in the background last time and not opened yet: still news to the player.
      if (!best && r.version === now && !r.confirmed) return (this.last = { state: 'installed', version: now, from: r.previous || this.shellVersion, notes: r.notes, folder: null });
      if (!best) return (this.last = { state: seen.length ? 'up-to-date' : 'no-folder', version: now, folder: seen[0] || null });
      const { dir, m } = best;
      if (compare(m.minShell || '0.0.0', this.shellVersion) > 0) return (this.last = { state: 'needs-rebuild', version: now, available: m.version, notes: m.notes || [], folder: dir });
      this.install(path.join(dir, path.basename(String(m.file))), m);
      // Go back to the last version that is known to load, which is not `now` when that one was never opened.
      const back = r.version === now && !r.confirmed ? r.previous : now;
      const previous = back === this.shellVersion ? null : back;
      writeJson(this.recFile, { version: m.version, previous, confirmed: false, bad: r.bad, notes: m.notes || [] });
      this.clean(m.version, previous, this.serving);
      return (this.last = { state: 'installed', version: m.version, from: now, notes: m.notes || [], folder: dir });
    } catch (e) {
      return (this.last = { state: 'error', version: this.version(), message: String((e && e.message) || e) });
    }
  }
  /**
   * Looks on GitHub and installs a newer version from there. `get(url, maxBytes)` returns a Buffer or throws.
   * Never throws: without a connection the result of the last check stays, marked online: false.
   */
  async checkOnline(get) {
    let online = true, found = false;
    try {
      const m = JSON.parse((await get(ONLINE + 'latest.json', 1024 * 1024)).toString('utf8'));
      if (parse(m.version) && compare(m.version, this.version()) > 0 && !this.rec().bad.includes(m.version)) {
        if (compare(m.minShell || '0.0.0', this.shellVersion) <= 0) {
          const name = path.basename(String(m.file)), buf = await get(ONLINE + encodeURIComponent(name), MAX_PACK);
          fs.mkdirSync(this.downloadDir, { recursive: true });
          fs.writeFileSync(path.join(this.downloadDir, name), buf);
        }
        writeJson(path.join(this.downloadDir, 'latest.json'), m);
        found = true;
      }
    } catch { online = false; }
    if (found) this.check();
    else if (online && ['idle', 'no-folder'].includes(this.last.state)) this.last = { state: 'up-to-date', version: this.version(), folder: null };
    return (this.last = { ...this.last, online });
  }
  install(file, m) {
    const buf = fs.readFileSync(file);
    if (crypto.createHash('sha256').update(buf).digest('hex') !== m.sha256) throw new Error(`The ${m.version} update file is incomplete or damaged; it was not installed`);
    const files = JSON.parse(zlib.gunzipSync(buf, { maxOutputLength: 200 * 1024 * 1024 }).toString('utf8')).files;
    const dest = this.dirFor(m.version), tmp = dest + '.part';
    fs.rmSync(tmp, { recursive: true, force: true });
    for (const [rel, b64] of Object.entries(files)) {
      const f = path.resolve(tmp, rel);
      if (!f.startsWith(tmp + path.sep)) throw new Error('The update file contains an unsafe path; it was not installed');
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    }
    if (!fs.existsSync(path.join(tmp, 'index.html'))) throw new Error('The update file has no start page; it was not installed');
    fs.rmSync(dest, { recursive: true, force: true });
    move(tmp, dest);
  }
  /** Keeps the named versions only. */
  clean(...keep) {
    for (const d of fs.readdirSync(this.appDir, { withFileTypes: true })) if (d.isDirectory() && !keep.includes(d.name)) fs.rmSync(path.join(this.appDir, d.name), { recursive: true, force: true });
  }
  /** The screens finished loading: this version is good. */
  confirm() { const r = this.rec(); if (this.unconfirmed()) writeJson(this.recFile, { ...r, confirmed: true }); }
  unconfirmed() { const r = this.rec(); return !!r.version && !r.confirmed && (this.serving ?? this.version()) === r.version; }
  /** The new version did not load: go back and do not try it again. */
  rollback() {
    const r = this.rec(); if (!r.version || (this.serving && this.serving !== r.version)) return null;
    writeJson(this.recFile, { version: r.previous, previous: null, confirmed: true, bad: [...new Set([...r.bad, r.version])] });
    this.last = { state: 'rolled-back', failed: r.version, version: this.version() };
    return this.last;
  }
}
module.exports = { Updater, compare, searchDirs, ONLINE };
