// Electron main process: window, offline app:// protocol, atomic file IO, dialogs, PDF/print.
const { app, BrowserWindow, ipcMain, dialog, protocol, net, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { Updater } = require('./updater.cjs');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
// Only one copy runs at a time. A second launch exits at once (app.exit, not app.quit, so none of the
// setup below runs in it) and the first copy brings its window forward.
if (!app.requestSingleInstanceLock()) app.exit(0);

const DATA = 'GolfClashOptimizer-data';
const exeDir = () => process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(app.getPath('exe'));
/** Portable .exe: data sits beside it. Unpacked app: use the same folder when it is one level up, else the per-user folder. */
function dataDir() {
  const portable = process.env.PORTABLE_EXECUTABLE_DIR, shared = path.join(exeDir(), '..', DATA);
  const dir = portable ? path.join(portable, DATA) : app.isPackaged && fs.existsSync(shared) ? path.resolve(shared) : path.join(app.getPath('userData'), 'data');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
const stateFile = () => path.join(dataDir(), 'state.json');

/** The file a player opens: the portable .exe itself, not the copy it unpacks to a temporary folder. */
const appFile = () => process.env.PORTABLE_EXECUTABLE_FILE || app.getPath('exe');
const shortcutFile = () => path.join(app.getPath('desktop'), 'Golf Clash Optimizer.lnk');
/** 'none' can be added, 'exists' is there already, 'unneeded' when the app file itself is on the desktop or this isn't Windows. */
function shortcutState() {
  if (process.platform !== 'win32' || path.resolve(path.dirname(appFile())).toLowerCase() === path.resolve(app.getPath('desktop')).toLowerCase()) return 'unneeded';
  return fs.existsSync(shortcutFile()) ? 'exists' : 'none';
}

function atomicWrite(file, content) {
  const tmp = file + '.tmp';
  const fd = fs.openSync(tmp, 'w');
  try { fs.writeSync(fd, content); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  if (fs.existsSync(file)) fs.copyFileSync(file, file + '.bak');
  fs.renameSync(tmp, file);
}

function readJsonSafe(file) {
  try { const t = fs.readFileSync(file, 'utf8'); JSON.parse(t); return t; } catch { return null; }
}

let win, updater;
// Dialogs attach to the main window only while it exists.
const live = () => (win && !win.isDestroyed() ? win : null);
const saveDialog = (o) => (live() ? dialog.showSaveDialog(live(), o) : dialog.showSaveDialog(o));
const openDialog = (o) => (live() ? dialog.showOpenDialog(live(), o) : dialog.showOpenDialog(o));
function createWindow() {
  win = new BrowserWindow({
    width: 1500, height: 960, minWidth: 980, minHeight: 640, show: false, backgroundColor: '#f5f7f4',
    title: 'Golf Clash Optimizer', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  win.setMenuBarVisibility(false);
  win.once('ready-to-show', () => { if (win && !win.isDestroyed()) win.show(); });
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('render-process-gone', goBack);
  win.webContents.on('did-fail-load', (_e, code, _d, _u, main) => { if (main && code !== -3) goBack(); });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) e.preventDefault(); });
  loadApp();
}

/** Loads the screens. A freshly installed version must report "ready" within 20 s, or the previous one is restored. */
let readyTimer = null;
function loadApp() {
  if (!live()) return;
  clearTimeout(readyTimer);
  updater.begin();
  if (updater.unconfirmed()) readyTimer = setTimeout(goBack, 20000);
  win.loadURL('app://local/index.html');
}
function goBack() { clearTimeout(readyTimer); if (updater.unconfirmed() && updater.rollback()) loadApp(); }

/** Downloads one file for the updater, with a size limit and a time limit. */
async function download(url, maxBytes) {
  const res = await net.fetch(url, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(maxBytes > 1e7 ? 120000 : 10000) });
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  if (Number(res.headers.get('content-length')) > maxBytes) throw new Error('Download is too large');
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > maxBytes) throw new Error('Download is too large');
  return buf;
}
/** One online check at a time; everyone who asks meanwhile gets the same answer. */
let online = null;
const checkOnline = () => (online ??= updater.checkOnline(download).finally(() => { online = null; }));
const updateStatus = () => ({ ...updater.last, version: updater.last.state === 'installed' ? updater.last.version : updater.serving ?? updater.version(), shell: updater.shellVersion });

app.whenReady().then(() => {
  updater = new Updater({ dataDir: dataDir(), bundledRoot: path.join(__dirname, '..', 'dist'), shellVersion: app.getVersion(), exeDir: exeDir(), chosenFolder: (() => { try { return JSON.parse(readJsonSafe(stateFile()) || '{}').settings?.updateFolder || null; } catch { return null; } })() });
  updater.check(); // before the window opens, so a new version is used straight away
  protocol.handle('app', (req) => {
    const u = new URL(req.url);
    const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html';
    const file = updater.resolve(rel);
    if (!file) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });

  ipcMain.handle('state:load', () => {
    const main = readJsonSafe(stateFile());
    if (main) return main;
    const bak = readJsonSafe(stateFile() + '.bak'); // recovery after an interrupted write or corruption
    if (fs.existsSync(stateFile()) && !main) fs.copyFileSync(stateFile(), stateFile() + `.corrupt-${Date.now()}`);
    return bak;
  });
  ipcMain.handle('state:save', (_e, json) => { JSON.parse(json); atomicWrite(stateFile(), json); });
  ipcMain.handle('app:dataDir', () => dataDir());
  ipcMain.handle('shortcut:state', () => shortcutState());
  // Replaces an older shortcut of the app, so it also repairs one after the app file was moved.
  ipcMain.handle('shortcut:create', () => {
    if (shortcutState() === 'unneeded') return false;
    try { return shell.writeShortcutLink(shortcutFile(), 'create', { target: appFile(), cwd: path.dirname(appFile()), description: 'Golf Clash Optimizer' }); } catch { return false; }
  });
  ipcMain.handle('app:ready', () => { clearTimeout(readyTimer); updater.confirm(); void checkOnline(); });
  ipcMain.handle('update:status', async () => { if (updater.last.state !== 'installed') await online; return updateStatus(); });
  ipcMain.handle('update:check', async (_e, folder) => { updater.chosenFolder = folder || null; updater.check(); await checkOnline(); return updateStatus(); });
  ipcMain.handle('update:apply', () => { loadApp(); });
  ipcMain.handle('update:chooseFolder', async () => { const r = await openDialog({ properties: ['openDirectory'], title: 'Folder with app updates' }); return r.canceled ? null : r.filePaths[0]; });

  ipcMain.handle('file:save', async (_e, { defaultName, content, filters }) => {
    const r = await saveDialog({ defaultPath: path.join(app.getPath('documents'), defaultName), filters });
    if (r.canceled || !r.filePath) return null;
    atomicWrite(r.filePath, typeof content === 'string' ? content : Buffer.from(content));
    return r.filePath;
  });
  ipcMain.handle('file:open', async (_e, { filters, multi, binary }) => {
    const r = await openDialog({ filters, properties: multi ? ['openFile', 'multiSelections'] : ['openFile'] });
    if (r.canceled) return [];
    return r.filePaths.map((p) => {
      const st = fs.statSync(p);
      if (st.size > 60 * 1024 * 1024) throw new Error(`${path.basename(p)} is larger than 60 MB`);
      return { name: path.basename(p), content: binary ? new Uint8Array(fs.readFileSync(p)) : fs.readFileSync(p, 'utf8') };
    });
  });

  const renderHidden = async (html) => {
    const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, javascript: false } });
    await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    return w;
  };
  ipcMain.handle('print:pdf', async (_e, { html, landscape, defaultName }) => {
    const w = await renderHidden(html);
    try {
      const pdf = await w.webContents.printToPDF({ pageSize: 'Letter', landscape, printBackground: true, margins: { marginType: 'none' }, preferCSSPageSize: true });
      const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      // Skia writes page objects uncompressed; 0 means the count could not be read, so only a confirmed overflow blocks the save.
      if (pages > 1) throw new Error(`Layout produced ${pages} pages; expected exactly 1`);
      const r = await saveDialog({ defaultPath: path.join(app.getPath('documents'), defaultName), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
      if (r.canceled || !r.filePath) return null;
      atomicWrite(r.filePath, pdf);
      return r.filePath;
    } finally { w.destroy(); }
  });
  // Printing a hidden window is unreliable on Windows (no dialog, or a blank page), so Print renders the
  // same one-page PDF and opens it in the default PDF viewer, where the system print dialog works.
  ipcMain.handle('print:html', async (_e, { html, landscape }) => {
    const w = await renderHidden(html);
    try {
      const pdf = await w.webContents.printToPDF({ pageSize: 'Letter', landscape, printBackground: true, margins: { marginType: 'none' }, preferCSSPageSize: true });
      const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      if (pages > 1) throw new Error(`Layout produced ${pages} pages; expected exactly 1`);
      const dir = path.join(app.getPath('temp'), 'GolfClashOptimizer-print');
      fs.mkdirSync(dir, { recursive: true });
      for (const f of fs.readdirSync(dir)) { try { if (Date.now() - fs.statSync(path.join(dir, f)).mtimeMs > 864e5) fs.unlinkSync(path.join(dir, f)); } catch {} }
      const file = path.join(dir, `wind-cards-${Date.now()}.pdf`);
      fs.writeFileSync(file, pdf);
      const err = await shell.openPath(file);
      if (err) throw new Error(`Couldn't open the PDF viewer: ${err}`);
      return file;
    } finally { w.destroy(); }
  });

  createWindow();
});
app.on('second-instance', () => {
  if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
  else if (app.isReady()) createWindow(); // the window was closed but the app was still running: open a fresh one
});
app.on('window-all-closed', () => app.quit());
