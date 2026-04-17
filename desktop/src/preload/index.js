const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('echo', {
  saveToken: (token) => ipcRenderer.invoke('auth:save-token', token),
  getHistory: () => ipcRenderer.invoke('clipboard:history'),
  onNewItem: (cb) => {
    ipcRenderer.on('history:new', (_e, item) => cb(item))
  }
})
