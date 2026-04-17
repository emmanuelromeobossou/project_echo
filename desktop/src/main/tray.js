const { Tray, Menu, app, nativeImage } = require('electron')
const path = require('node:path')

let tray = null

function setupTray(mainWindow) {
  const iconPath = path.join(__dirname, '..', '..', 'assets', 'tray-icon.png')
  const icon = nativeImage.createFromPath(iconPath)
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon)

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Echo', enabled: false },
    { type: 'separator' },
    { label: 'Ouvrir l\'historique', click: () => mainWindow.show() },
    {
      label: 'Pause synchronisation',
      type: 'checkbox',
      checked: false
    },
    { type: 'separator' },
    { label: 'Paramètres', click: () => mainWindow.show() },
    { label: 'Quitter', click: () => { app.isQuiting = true; app.quit() } }
  ])

  tray.setToolTip('Echo — Synchronisé')
  tray.setContextMenu(contextMenu)
  tray.on('click', () => mainWindow.show())
}

module.exports = { setupTray }
