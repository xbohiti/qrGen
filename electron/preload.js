const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('qrgen', {
  generate: (text) => ipcRenderer.invoke('qr:generate', text),
  saveToDesktop: (text) => ipcRenderer.invoke('qr:save-desktop', text),
  save: (text) => ipcRenderer.invoke('qr:save', text),
  openHub: () => ipcRenderer.invoke('app:open-hub'),
});
