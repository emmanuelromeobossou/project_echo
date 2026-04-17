const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('node:path')

const { setupTray } = require('./tray')
const { startClipboardWatcher, stopClipboardWatcher, onClipboardReceived } = require('./clipboard')
const { connectWebSocket, disconnectWebSocket, getSocket } = require('./websocket')
const store = require('./store')

let mainWindow

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 420,
    height: 640,
    show: false,
    frame: process.platform !== 'darwin',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    backgroundColor: '#131318',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, '..', 'preload', 'index.js')
    }
  })

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'))
  mainWindow.on('close', (e) => {
    if (!app.isQuiting) {
      e.preventDefault()
      mainWindow.hide()
    }
  })
}

app.whenReady().then(async () => {
  createMainWindow()
  setupTray(mainWindow)

  const token = store.get('token')
  if (token) {
    const socket = connectWebSocket(token)
    socket.on('clipboard:receive', onClipboardReceived)
    startClipboardWatcher((item) => {
      const socket = getSocket()
      socket?.emit('clipboard:push', item)
      mainWindow.webContents.send('history:new', item)
    })
  }
})

ipcMain.handle('auth:save-token', async (_e, token) => {
  store.set('token', token)
  return true
})

ipcMain.handle('clipboard:history', async () => store.get('history', []))

app.on('window-all-closed', (e) => {
  if (process.platform !== 'darwin') {
    e.preventDefault()
  }
})

app.on('before-quit', () => {
  app.isQuiting = true
  stopClipboardWatcher()
  disconnectWebSocket()
})
