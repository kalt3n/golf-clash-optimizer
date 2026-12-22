// Narrow, typed bridge between the sandboxed UI and the main process.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('gcApi', {
  loadState: () => ipcRenderer.invoke('state:load'),
  saveState: (json) => ipcRenderer.invoke('state:save', json),
  saveFile: (opts) => ipcRenderer.invoke('file:save', opts),
  openFile: (opts) => ipcRenderer.invoke('file:open', opts),
  printToPdf: (html, landscape, defaultName) => ipcRenderer.invoke('print:pdf', { html, landscape, defaultName }),
  printHtml: (html, landscape) => ipcRenderer.invoke('print:html', { html, landscape }),
  dataDir: () => ipcRenderer.invoke('app:dataDir'),
  shortcutState: () => ipcRenderer.invoke('shortcut:state'),
  createShortcut: () => ipcRenderer.invoke('shortcut:create'),
  ready: () => ipcRenderer.invoke('app:ready'),
  updateStatus: () => ipcRenderer.invoke('update:status'),
  checkForUpdate: (folder) => ipcRenderer.invoke('update:check', folder),
  applyUpdate: () => ipcRenderer.invoke('update:apply'),
  chooseUpdateFolder: () => ipcRenderer.invoke('update:chooseFolder'),
});
