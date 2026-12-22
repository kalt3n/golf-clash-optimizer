// Starts the packaged app in an empty folder and checks that the first screen draws, that GitHub answers the update check and,
// on Windows, that the desktop shortcut it offers is made and opens the app. It replaces a shortcut of that name on this computer.
// Run: node scripts/check-exe.mjs <path to the app> [extra arguments]
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

const [source, ...extra] = process.argv.slice(2), port = 9333, dir = mkdtempSync(join(tmpdir(), 'gco-'));
// The portable .exe keeps its data beside itself, so it runs from its own folder like a player's copy.
const exe = source.endsWith('.exe') ? join(dir, basename(source)) : resolve(source);
if (source.endsWith('.exe')) copyFileSync(source, exe);
const app = spawn(exe, [...extra, `--remote-debugging-port=${port}`], { stdio: 'inherit' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const powershell = (command) => spawnSync('powershell', ['-NoProfile', '-Command', command], { encoding: 'utf8' }).stdout.trim();
/** Process ids of open app windows. */
const windows = () => powershell("(Get-Process | Where-Object { $_.MainWindowTitle -eq 'Golf Clash Optimizer' }).Id");
const stop = () => { if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(app.pid), '/T', '/F']); else app.kill(); };

/** Runs one expression in the app's window. */
async function evaluate(url, expression) {
  const ws = new WebSocket(url);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('Could not connect to the window')); });
  const reply = new Promise((ok) => { ws.onmessage = (e) => ok(JSON.parse(e.data)); });
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
  const r = await reply; ws.close();
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result.result.value;
}

let failed = null;
try {
  let page;
  for (let i = 0; i < 90 && !page; i++) {
    await wait(1000);
    page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.url.startsWith('app://'))).catch(() => undefined);
  }
  if (!page) throw new Error('The window did not open within 90 seconds');
  await wait(3000);
  const seen = JSON.parse(await evaluate(page.webSocketDebuggerUrl, `(async () => JSON.stringify({ heading: document.querySelector('h1')?.innerText, update: await window.gcApi.checkForUpdate(null), data: await window.gcApi.dataDir() }))()`));
  console.log(seen);
  if (!/^Welcome/.test(seen.heading ?? '')) throw new Error('A new copy should show the welcome screen');
  if (seen.update.online !== true) throw new Error('The update check could not reach GitHub');
  if (!['up-to-date', 'installed'].includes(seen.update.state)) throw new Error(`Unexpected update state: ${seen.update.state}`);
  if (process.platform === 'win32') {
    const lnk = join(powershell("[Environment]::GetFolderPath('Desktop')"), 'Golf Clash Optimizer.lnk'), had = existsSync(lnk);
    if (had) throw new Error(`${lnk} exists already, so this check can't tell whether the app made it`);
    const asked = await evaluate(page.webSocketDebuggerUrl, `(async () => {
      const box = document.querySelector('.welcome input[type=checkbox]'); if (!box?.checked) return false;
      [...document.querySelectorAll('.welcome button')].find((b) => b.innerText.startsWith('Type them in')).click();
      await new Promise((r) => setTimeout(r, 2000)); return !document.querySelector('.welcome'); })()`);
    if (!asked || !existsSync(lnk)) throw new Error('The welcome screen should offer a desktop shortcut and make it');
    const target = powershell(`(New-Object -ComObject WScript.Shell).CreateShortcut('${lnk}').TargetPath`);
    console.log({ shortcut: lnk, target });
    if (realpathSync.native(target).toLowerCase() !== realpathSync.native(exe).toLowerCase()) throw new Error('The shortcut points to the wrong file');
    stop(); await wait(3000);
    powershell(`Start-Process '${lnk}'`);
    let open = false;
    for (let i = 0; i < 60 && !open; i++) { await wait(1000); open = windows() !== ''; }
    if (!open) throw new Error('The shortcut did not open the app');
    console.log('The shortcut opens the app.');
    for (const id of windows().split(/\s+/)) spawnSync('taskkill', ['/pid', id, '/T', '/F']);
  }
} catch (e) { failed = e; }
stop();
if (failed) { console.error(failed.message); process.exit(1); }
console.log('The app starts, draws and can update itself.');
process.exit(0);
