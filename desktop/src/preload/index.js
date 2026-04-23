const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('echo', {
  platform: process.platform,

  // Auth
  saveToken: (token) => ipcRenderer.invoke('auth:save-token', token),
  clearToken: () => ipcRenderer.invoke('auth:clear-token'),
  hasToken: () => ipcRenderer.invoke('auth:has-token'),
  auth: {
    requestCode: (email) => ipcRenderer.invoke('auth:request-code', email),
    verifyCode: (payload) => ipcRenderer.invoke('auth:verify-code', payload)
  },

  // Clipboard history
  getHistory: () => ipcRenderer.invoke('clipboard:history'),
  clearHistory: () => ipcRenderer.invoke('clipboard:clear'),
  toggleFavorite: (id) => ipcRenderer.invoke('clipboard:toggle-favorite', id),
  getFavorites: () => ipcRenderer.invoke('clipboard:favorites'),
  removeItem: (id) => ipcRenderer.invoke('clipboard:remove', id),
  getItemPlain: (id) => ipcRenderer.invoke('clipboard:get-plain', id),
  copyItem: (id) => ipcRenderer.invoke('clipboard:copy-item', id),
  onNewItem: (cb) => ipcRenderer.on('history:new', (_e, item) => cb(item)),
  onItemUpdated: (cb) => ipcRenderer.on('history:update', (_e, item) => cb(item)),
  onHistoryCleared: (cb) => ipcRenderer.on('history:cleared', () => cb()),

  // Devices
  listDevices: () => ipcRenderer.invoke('devices:list'),

  // Security
  securityInfo: () => ipcRenderer.invoke('security:info'),
  rotateKey: () => ipcRenderer.invoke('security:rotate-key'),

  // App / settings
  appInfo: () => ipcRenderer.invoke('app:info'),
  getAutostart: () => ipcRenderer.invoke('app:autostart:get'),
  setAutostart: (v) => ipcRenderer.invoke('app:autostart:set', v),
  getTheme: () => ipcRenderer.invoke('theme:get'),
  setTheme: (t) => ipcRenderer.invoke('theme:set', t),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (patch) => ipcRenderer.invoke('settings:set', patch),
  openExternal: (url) => ipcRenderer.invoke('shell:open-external', url),

  // Window + navigation
  onRoute: (cb) => ipcRenderer.on('nav:route', (_e, route) => cb(route)),
  window: (action) => ipcRenderer.invoke('window:action', action),

  // i18n
  i18n: {
    getLocale: () => ipcRenderer.invoke('i18n:get-locale'),
    supported: () => ipcRenderer.invoke('i18n:supported'),
    messages: (locale) => ipcRenderer.invoke('i18n:messages', locale),
    setLocale: (locale) => ipcRenderer.invoke('i18n:set-locale', locale),
    onChange: (cb) => ipcRenderer.on('i18n:changed', (_e, locale) => cb(locale))
  }
})
