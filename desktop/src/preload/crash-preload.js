const { contextBridge, ipcRenderer } = require('electron')

// Tiny preload for the crash dialog window. Surface only the bare minimum so
// the dialog itself can't be turned into a privilege-escalation vector if it
// somehow renders attacker-controlled content (it shouldn't, but defense in
// depth).
contextBridge.exposeInMainWorld('crash', {
  list: () => ipcRenderer.invoke('crash:list'),
  sendAll: (entries) => ipcRenderer.invoke('crash:send-all', entries),
  openLog: () => ipcRenderer.invoke('crash:open-log'),
  dismiss: () => ipcRenderer.invoke('crash:dismiss'),
  onAppend: (cb) => {
    const handler = (_e, entry) => cb(entry)
    ipcRenderer.on('crash:append', handler)
    return () => ipcRenderer.removeListener('crash:append', handler)
  }
})
