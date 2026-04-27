const { app, BrowserWindow, Menu, clipboard, nativeImage, ipcMain, globalShortcut, nativeTheme, shell, session } = require('electron')
const path = require('node:path')
const os = require('node:os')
const { machineIdSync } = require('node-machine-id')

// Load .env from the desktop/ project root so ECHO_API_URL / ECHO_WS_URL are
// picked up when the user runs `npm start` without inline env vars.
try {
  require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') })
} catch { /* dotenv optional in packaged builds */ }

const { setupTray, refreshTray } = require('./tray')
const { startClipboardWatcher, stopClipboardWatcher, onClipboardReceived, fetchAndDecryptBlob } = require('./clipboard')
const { connectWebSocket, disconnectWebSocket, getSocket } = require('./websocket')
const store = require('./store')
const i18n = require('./i18n')
const { decrypt, rotateKey, keyFingerprint, setActiveToken, clearActiveToken } = require('./encryption')

app.setName('Echo')
// Force process title so the dev menu bar / ps output show "Echo"
if (process.platform === 'darwin') {
  try { app.dock?.setMenu?.(null) } catch {}
}
process.title = 'Echo'

let mainWindow
let syncRunning = false
let syncToken = null

function buildAppMenu() {
  const isMac = process.platform === 'darwin'
  const template = [
    ...(isMac ? [{
      label: 'Echo',
      submenu: [
        { label: 'À propos d\u2019Echo', role: 'about' },
        { type: 'separator' },
        { label: 'Préférences\u2026', accelerator: 'Cmd+,', click: () => { mainWindow?.show(); mainWindow?.webContents.send('nav:route', 'settings') } },
        { type: 'separator' },
        { label: 'Masquer Echo', role: 'hide' },
        { label: 'Masquer les autres', role: 'hideOthers' },
        { label: 'Tout afficher', role: 'unhide' },
        { type: 'separator' },
        { label: 'Quitter Echo', accelerator: 'Cmd+Q', click: () => { app.isQuiting = true; app.quit() } }
      ]
    }] : []),
    {
      label: 'Fichier',
      submenu: [
        isMac ? { role: 'close', label: 'Fermer la fenêtre' } : { role: 'quit', label: 'Quitter' }
      ]
    },
    { label: 'Édition', submenu: [
      { role: 'undo', label: 'Annuler' },
      { role: 'redo', label: 'Rétablir' },
      { type: 'separator' },
      { role: 'cut', label: 'Couper' },
      { role: 'copy', label: 'Copier' },
      { role: 'paste', label: 'Coller' },
      { role: 'selectAll', label: 'Tout sélectionner' }
    ]},
    { label: 'Affichage', submenu: [
      ...(app.isPackaged ? [] : [
        { role: 'reload', label: 'Recharger' },
        { role: 'toggleDevTools', label: 'Outils de développement' },
        { type: 'separator' }
      ]),
      { role: 'togglefullscreen', label: 'Plein écran' }
    ]},
    { label: 'Fenêtre', submenu: [
      { role: 'minimize', label: 'Réduire' },
      { role: 'zoom', label: 'Zoom' }
    ]}
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function thisDevice() {
  let id
  try { id = machineIdSync({ original: true }) } catch { id = 'local' }
  return {
    id,
    name: os.hostname(),
    platform: process.platform,
    type: process.platform === 'darwin' ? 'desktop-mac' : process.platform === 'win32' ? 'desktop-win' : 'desktop-linux',
    online: true,
    lastSeen: Date.now(),
    current: true
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 880,
    height: 600,
    minWidth: 720,
    minHeight: 520,
    show: false,
    frame: process.platform === 'darwin',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    backgroundColor: '#131318',
    icon: path.join(__dirname, '..', '..', 'assets', 'icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      // sandbox stays off because the existing preload uses Node-style require()
      // for the contextBridge wiring. contextIsolation alone is enough to keep
      // renderer code from touching Node APIs.
      sandbox: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      experimentalFeatures: false,
      devTools: !app.isPackaged,
      preload: path.join(__dirname, '..', 'preload', 'index.js')
    }
  })

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'))

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
    mainWindow.focus()
  })

  // Reject any in-app navigation away from the bundled renderer, and force
  // every window.open / target="_blank" to open in the user's default browser
  // instead of a chromeless Electron window.
  mainWindow.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) {
      e.preventDefault()
      if (/^https?:\/\//i.test(url)) shell.openExternal(url)
    }
  })
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })

  if (app.isPackaged) {
    mainWindow.webContents.on('devtools-opened', () => {
      mainWindow.webContents.closeDevTools()
    })
  }

  mainWindow.webContents.on('did-fail-load', (_e, code, desc) => {
    console.error('[renderer] failed to load:', code, desc)
  })

  mainWindow.on('close', (e) => {
    if (!app.isQuiting) {
      e.preventDefault()
      mainWindow.hide()
    }
  })
}

function makePreview(item) {
  try {
    if (item.type === 'image') {
      const { width, height } = item.metadata || {}
      return width && height ? `Image · ${width}×${height}` : 'Image'
    }
    const plain = decrypt(item.content)
    return plain.length > 120 ? plain.slice(0, 120) + '…' : plain
  } catch {
    return '(chiffré)'
  }
}

function hydrate(item) {
  if (item.type !== 'image') return item
  // Items captured locally or received from a peer already carry the plain
  // thumbnail when they land in the store. Legacy items only have the
  // encrypted data URL inline in `content` and need to be decrypted on read.
  if (item.thumbnail) return item
  if (item.fileUrl) return item
  try {
    return { ...item, thumbnail: decrypt(item.content) }
  } catch {
    return item
  }
}

function pushItemToRenderer(item) {
  if (!mainWindow || mainWindow.isDestroyed()) return
  const history = store.get('history', [])
  const existingIndex = item.id ? history.findIndex((h) => h.id === item.id) : -1
  const stored = {
    ...(existingIndex >= 0 ? history[existingIndex] : {}),
    ...item,
    id: item.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: item.timestamp || (existingIndex >= 0 ? history[existingIndex].timestamp : Date.now()),
    preview: item.preview || makePreview(item),
    device: item.device || 'this-device'
  }
  if (existingIndex >= 0) {
    history[existingIndex] = stored
  } else {
    history.unshift(stored)
    if (history.length > 200) history.pop()
  }
  store.set('history', history)
  mainWindow.webContents.send(existingIndex >= 0 ? 'history:update' : 'history:new', hydrate(stored))
}

function startSync() {
  const token = store.get('token')
  if (!token) return
  if (syncRunning && syncToken === token) return
  if (syncRunning) stopSync()

  syncToken = token
  // Derive the AES key from the JWT's userId so this device can decrypt items
  // encrypted by any other device signed into the same account.
  if (token !== 'anonymous') setActiveToken(token)
  const offline = token === 'anonymous' || process.env.ECHO_OFFLINE === '1'
  if (!offline) {
    const socket = connectWebSocket(token)
    socket.on('clipboard:receive', async (item) => {
      try {
        const enriched = await onClipboardReceived(item)
        pushItemToRenderer(enriched || item)
      } catch (err) {
        console.error('[sync] receive failed:', err.message)
      }
    })
  }

  startClipboardWatcher((item) => {
    const { autoSync = true } = store.get('settings', {})
    const currentlyOffline = syncToken === 'anonymous' || process.env.ECHO_OFFLINE === '1'
    // `pending:true` is the optimistic first callback for images: show it in
    // the local UI straight away, but hold off on the socket emit until the
    // upload finishes (second callback) so peers don't receive a broken ref.
    const shouldPush = !item.pending && !currentlyOffline && autoSync &&
      (item.type !== 'image' || item.fileUrl || item.content)
    if (shouldPush) {
      const { thumbnail, pending, replaces, ...payload } = item
      getSocket()?.emit('clipboard:push', payload)
    }
    pushItemToRenderer(item)
  })
  syncRunning = true
  console.log(`[sync] started${offline ? ' (offline mode)' : ''}`)
}

function stopSync() {
  if (!syncRunning) return
  stopClipboardWatcher()
  disconnectWebSocket()
  clearActiveToken()
  syncRunning = false
  syncToken = null
}

app.whenReady().then(async () => {
  if (process.platform === 'darwin' && app.dock) {
    const dockIcon = path.join(__dirname, '..', '..', 'assets', 'icon.png')
    try { app.dock.setIcon(dockIcon) } catch {}
  }

  // CSP as a real HTTP response header — the <meta> tag in index.html is a
  // fallback, but a header can't be overridden by injected content and covers
  // every response the renderer loads. Allow the backend host for XHR/WS.
  const apiOrigin = (() => {
    try { return new URL(backendBaseUrl()).origin } catch { return '' }
  })()
  const connectSrc = ["'self'", apiOrigin, apiOrigin.replace(/^http/, 'ws')].filter(Boolean).join(' ')
  const csp = [
    "default-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "script-src 'self'",
    "img-src 'self' data: blob:",
    `connect-src ${connectSrc}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'none'",
    "object-src 'none'"
  ].join('; ')
  session.defaultSession.webRequest.onHeadersReceived((details, cb) => {
    cb({ responseHeaders: { ...details.responseHeaders, 'Content-Security-Policy': [csp] } })
  })
  // Deny every permission request by default — the renderer doesn't need
  // camera, mic, geolocation, notifications, etc.
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false))

  nativeTheme.themeSource = store.get('theme', 'system')
  buildAppMenu()
  createMainWindow()
  setupTray(mainWindow)

  const accelerator = process.platform === 'darwin' ? 'Cmd+Shift+V' : 'Ctrl+Shift+V'
  globalShortcut.register(accelerator, () => {
    if (!mainWindow) return
    mainWindow.show()
    mainWindow.focus()
    mainWindow.webContents.send('nav:route', 'history')
  })

  if (store.get('token')) startSync()
})

ipcMain.handle('auth:save-token', async (_e, token) => {
  store.set('token', token)
  startSync()
  return true
})

ipcMain.handle('auth:clear-token', async () => {
  stopSync()
  store.delete('token')
  return true
})

ipcMain.handle('auth:has-token', async () => Boolean(store.get('token')))

function backendBaseUrl() {
  return process.env.ECHO_API_URL || process.env.ECHO_WS_URL || 'http://localhost:3000'
}

async function callBackend(pathname, body) {
  const res = await fetch(backendBaseUrl() + pathname, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept-Language': i18n.getLocale()
    },
    body: JSON.stringify(body)
  })
  let data = null
  try { data = await res.json() } catch {}
  return { status: res.status, ok: res.ok, data: data || {} }
}

ipcMain.handle('auth:request-code', async (_e, email) => {
  try {
    const r = await callBackend('/api/auth/request-code', { email })
    if (!r.ok) {
      return { ok: false, error: r.data.error || 'request_failed', message: r.data.message || null, status: r.status }
    }
    return { ok: true, isNewAccount: !!r.data.isNewAccount, ttlMinutes: r.data.ttlMinutes || 10, message: r.data.message || null }
  } catch (err) {
    return { ok: false, error: 'network_error', message: err.message, status: 0 }
  }
})

ipcMain.handle('auth:verify-code', async (_e, payload) => {
  try {
    const dev = thisDevice()
    const body = {
      email: payload?.email,
      code: payload?.code,
      device: {
        name: dev.name,
        type: 'desktop',
        os: `${os.type()} ${os.release()}`,
        fingerprint: dev.id
      }
    }
    const r = await callBackend('/api/auth/verify-code', body)
    if (!r.ok || !r.data?.token) {
      return { ok: false, error: r.data.error || 'verify_failed', message: r.data.message || null, status: r.status }
    }
    store.set('token', r.data.token)
    startSync()
    return { ok: true, userId: r.data.userId, deviceId: r.data.deviceId }
  } catch (err) {
    return { ok: false, error: 'network_error', message: err.message, status: 0 }
  }
})

ipcMain.handle('clipboard:history', async () => store.get('history', []).map(hydrate))

ipcMain.handle('clipboard:clear', async () => {
  store.set('history', [])
  return true
})

ipcMain.handle('clipboard:toggle-favorite', async (_e, id) => {
  const items = store.get('history', [])
  const next = items.map((it) => (it.id === id ? { ...it, favorite: !it.favorite } : it))
  store.set('history', next)
  return next.find((it) => it.id === id)?.favorite ?? false
})

ipcMain.handle('clipboard:favorites', async () => {
  return store.get('history', []).filter((it) => it.favorite).map(hydrate)
})

ipcMain.handle('clipboard:remove', async (_e, id) => {
  store.set('history', store.get('history', []).filter((it) => it.id !== id))
  return true
})

ipcMain.handle('clipboard:get-plain', async (_e, id) => {
  const it = store.get('history', []).find((x) => x.id === id)
  if (!it) return null
  const meta = { type: it.type, metadata: it.metadata, timestamp: it.timestamp, favorite: !!it.favorite, name: it.name || null }
  try {
    if (it.type === 'image' && it.fileUrl) {
      const buf = await fetchAndDecryptBlob(it.fileUrl)
      return { ...meta, plain: `data:${it.mimeType || 'image/png'};base64,${buf.toString('base64')}` }
    }
    const plain = decrypt(it.content)
    return { ...meta, plain }
  } catch {
    return { ...meta, plain: null, error: 'decrypt-failed' }
  }
})

ipcMain.handle('clipboard:copy-item', async (_e, id) => {
  const it = store.get('history', []).find((x) => x.id === id)
  if (!it) return false
  try {
    if (it.type === 'image') {
      if (it.fileUrl) {
        const buf = await fetchAndDecryptBlob(it.fileUrl)
        clipboard.writeImage(nativeImage.createFromBuffer(buf))
      } else {
        clipboard.writeImage(nativeImage.createFromDataURL(decrypt(it.content)))
      }
    } else {
      clipboard.writeText(decrypt(it.content))
    }
    return true
  } catch {
    return false
  }
})

// Maps a backend device row to the shape the renderer expects. Platform is
// derived for icon selection — backend only records "desktop"/"mobile" +
// free-form os string.
function mapBackendDevice(row, current) {
  // Backend `type` values are 'desktop' | 'android' | 'ios' (set at
  // auth/verify-code). Derive `platform` so the renderer can pick an icon
  // without having to know those tokens.
  const type = row.type || ''
  const osLower = String(row.os || '').toLowerCase()
  let platform = null
  if (type === 'ios') {
    platform = 'ios'
  } else if (type === 'android') {
    platform = 'android'
  } else if (osLower.includes('darwin') || osLower.includes('mac')) {
    platform = 'darwin'
  } else if (osLower.includes('windows')) {
    platform = 'win32'
  } else if (osLower.includes('linux')) {
    platform = 'linux'
  }
  const lastSeen = row.last_seen ? new Date(row.last_seen).getTime() : null
  // 90s heartbeat window — matches the device heartbeat cadence. Older than
  // that shows offline.
  const online = lastSeen ? (Date.now() - lastSeen) < 90_000 : false
  // Backend doesn't return device_fingerprint; best-effort match on name+type
  // so the current device doesn't show up twice.
  const isCurrent = row.name === current.name && type === 'desktop' && platform === current.platform
  return { id: row.id, name: row.name, type, platform, os: row.os, lastSeen, online, current: isCurrent }
}

ipcMain.handle('devices:list', async () => {
  const current = thisDevice()
  const token = store.get('token')
  if (!token || token === 'anonymous') {
    // Offline / unauthenticated — still show the local card so the screen
    // isn't empty.
    return [current]
  }
  try {
    const res = await fetch(backendBaseUrl() + '/api/devices', {
      headers: { Authorization: `Bearer ${token}`, 'Accept-Language': i18n.getLocale() }
    })
    if (!res.ok) {
      console.warn('[devices] backend returned', res.status)
      return [current]
    }
    const rows = await res.json()
    const mapped = rows.map((r) => mapBackendDevice(r, current))
    if (!mapped.some((d) => d.current)) {
      mapped.unshift(current)
    } else {
      mapped.sort((a, b) => (b.current ? 1 : 0) - (a.current ? 1 : 0))
    }
    return mapped
  } catch (err) {
    console.warn('[devices] fetch failed:', err.message)
    return [current]
  }
})

ipcMain.handle('security:info', async () => ({
  algorithm: 'AES-256-GCM',
  keyFingerprint: keyFingerprint(),
  keyStorage: process.platform === 'darwin' ? 'Keychain (macOS)' : process.platform === 'win32' ? 'DPAPI (Windows)' : 'libsecret (Linux)',
  itemCount: store.get('history', []).length
}))

ipcMain.handle('security:rotate-key', async () => {
  rotateKey()
  store.set('history', [])
  mainWindow?.webContents.send('history:cleared')
  return keyFingerprint()
})

ipcMain.handle('app:info', async () => ({
  version: app.getVersion(),
  name: app.getName(),
  electron: process.versions.electron,
  node: process.versions.node,
  os: `${os.type()} ${os.release()}`,
  arch: process.arch
}))

ipcMain.handle('app:autostart:get', async () => {
  try { return app.getLoginItemSettings().openAtLogin }
  catch { return false }
})
ipcMain.handle('app:autostart:set', async (_e, enabled) => {
  // Signed/packaged builds only — unsigned dev throws "Operation not permitted" on macOS.
  if (!app.isPackaged) {
    return { ok: false, value: false, reason: 'dev-unsigned' }
  }
  try {
    app.setLoginItemSettings({ openAtLogin: !!enabled, openAsHidden: true })
    return { ok: true, value: app.getLoginItemSettings().openAtLogin }
  } catch (err) {
    return { ok: false, value: app.getLoginItemSettings().openAtLogin, reason: err.message }
  }
})

ipcMain.handle('theme:get', async () => store.get('theme', 'system'))
ipcMain.handle('theme:set', async (_e, theme) => {
  const valid = ['light', 'dark', 'system'].includes(theme) ? theme : 'system'
  store.set('theme', valid)
  nativeTheme.themeSource = valid
  return valid
})

ipcMain.handle('shell:open-external', async (_e, url) => {
  if (/^https?:\/\//i.test(url)) shell.openExternal(url)
})

ipcMain.handle('settings:get', async () => store.get('settings', { autoSync: true, autoCopy: true }))
ipcMain.handle('settings:set', async (_e, patch) => {
  const current = store.get('settings', { autoSync: true, autoCopy: true })
  const next = { ...current, ...(patch || {}) }
  store.set('settings', next)
  return next
})

ipcMain.handle('window:action', async (_e, action) => {
  if (!mainWindow) return
  if (action === 'minimize') mainWindow.minimize()
  else if (action === 'maximize') mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
  else if (action === 'close') mainWindow.hide()
})

ipcMain.handle('i18n:get-locale', async () => i18n.getLocale())
ipcMain.handle('i18n:supported', async () => i18n.SUPPORTED)
ipcMain.handle('i18n:messages', async (_e, locale) => i18n.messages(locale || i18n.getLocale()))
ipcMain.handle('i18n:set-locale', async (_e, locale) => {
  const next = i18n.setLocale(locale)
  refreshTray()
  mainWindow?.webContents.send('i18n:changed', next)
  return next
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createMainWindow()
  } else {
    mainWindow?.show()
  }
})

app.on('window-all-closed', (e) => {
  if (process.platform !== 'darwin') {
    e.preventDefault()
  }
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})

app.on('before-quit', () => {
  app.isQuiting = true
  stopSync()
})
