const { Tray, Menu, app, nativeImage } = require('electron')
const path = require('node:path')

const i18n = require('./i18n')

let tray = null
let mainWin = null
let pauseSync = false

function resolveIcon() {
  const assets = path.join(__dirname, '..', '..', 'assets')
  if (process.platform === 'darwin') {
    const mac = nativeImage.createFromPath(path.join(assets, 'tray-iconTemplate.png'))
    if (!mac.isEmpty()) {
      mac.setTemplateImage(true)
      return mac
    }
  } else if (process.platform === 'win32') {
    const ico = nativeImage.createFromPath(path.join(assets, 'tray-icon.ico'))
    if (!ico.isEmpty()) return ico
  }
  const png = nativeImage.createFromPath(path.join(assets, 'tray-icon.png'))
  return png.isEmpty() ? nativeImage.createEmpty() : png
}

function buildMenu(mainWindow) {
  const status = i18n.t(pauseSync ? 'tray.statusPaused' : 'tray.statusSynced')

  const header = [
    { label: i18n.t('tray.statusHeader', { status }), enabled: false },
    { type: 'separator' }
  ]

  const core = [
    {
      label: i18n.t('tray.openHistory'),
      accelerator: process.platform === 'darwin' ? 'Cmd+Shift+V' : 'Ctrl+Shift+V',
      click: () => {
        mainWindow.show()
        mainWindow.focus()
        mainWindow.webContents.send('nav:route', 'history')
      }
    },
    {
      label: i18n.t(pauseSync ? 'tray.resume' : 'tray.pause'),
      click: () => {
        pauseSync = !pauseSync
        tray.setContextMenu(buildMenu(mainWindow))
        tray.setToolTip(i18n.t(pauseSync ? 'tray.tooltipPaused' : 'tray.tooltipSynced'))
      }
    }
  ]

  const tail = [
    { type: 'separator' },
    {
      label: i18n.t('tray.settings'),
      click: () => {
        mainWindow.show()
        mainWindow.focus()
        mainWindow.webContents.send('nav:route', 'settings')
      }
    },
    {
      label: i18n.t('tray.quit'),
      click: () => {
        app.isQuiting = true
        app.quit()
      }
    }
  ]

  return Menu.buildFromTemplate([...header, ...core, ...tail])
}

function setupTray(mainWindow) {
  mainWin = mainWindow
  tray = new Tray(resolveIcon())
  tray.setToolTip(i18n.t('tray.tooltipSynced'))
  tray.setContextMenu(buildMenu(mainWindow))

  if (process.platform === 'darwin') {
    tray.setIgnoreDoubleClickEvents(true)
  } else if (process.platform === 'win32') {
    tray.on('click', () => {
      if (mainWindow.isVisible() && mainWindow.isFocused()) {
        mainWindow.hide()
      } else {
        mainWindow.show()
        mainWindow.focus()
        mainWindow.webContents.send('nav:route', 'history')
      }
    })
    tray.on('double-click', () => {
      mainWindow.show()
      mainWindow.focus()
    })
  } else {
    tray.on('click', () => {
      mainWindow.show()
      mainWindow.focus()
    })
  }
}

function refreshTray() {
  if (!tray || !mainWin) return
  tray.setToolTip(i18n.t(pauseSync ? 'tray.tooltipPaused' : 'tray.tooltipSynced'))
  tray.setContextMenu(buildMenu(mainWin))
}

module.exports = { setupTray, refreshTray }
