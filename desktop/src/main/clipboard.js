const { clipboard, nativeImage } = require('electron')
const crypto = require('node:crypto')
const { encrypt, decrypt } = require('./encryption')
const store = require('./store')

let lastText = ''
let lastImageHash = ''
let interval = null
let onChangeCb = null

function hashImage(image) {
  const buf = image.toPNG()
  return crypto.createHash('sha1').update(buf).digest('hex')
}

function isUrl(text) {
  return /^https?:\/\//i.test(text.trim())
}

function startClipboardWatcher(cb) {
  onChangeCb = cb
  interval = setInterval(() => {
    const currentText = clipboard.readText()
    if (currentText && currentText !== lastText) {
      lastText = currentText
      onChangeCb?.({
        type: isUrl(currentText) ? 'url' : 'text',
        content: encrypt(currentText),
        metadata: {}
      })
      return
    }

    const image = clipboard.readImage()
    if (!image.isEmpty()) {
      const h = hashImage(image)
      if (h !== lastImageHash) {
        lastImageHash = h
        const dataUrl = image.toDataURL()
        onChangeCb?.({
          type: 'image',
          content: encrypt(dataUrl),
          metadata: {
            width: image.getSize().width,
            height: image.getSize().height
          }
        })
      }
    }
  }, 500)
}

function stopClipboardWatcher() {
  if (interval) {
    clearInterval(interval)
    interval = null
  }
}

function onClipboardReceived(item) {
  const { autoCopy = true } = store.get('settings', {})
  if (!autoCopy) return
  try {
    const plaintext = decrypt(item.content)
    if (item.type === 'text' || item.type === 'url') {
      clipboard.writeText(plaintext)
      lastText = plaintext
    } else if (item.type === 'image') {
      const img = nativeImage.createFromDataURL(plaintext)
      clipboard.writeImage(img)
      lastImageHash = hashImage(img)
    }
  } catch (err) {
    console.error('[clipboard] decrypt failed:', err.message)
  }
}

module.exports = { startClipboardWatcher, stopClipboardWatcher, onClipboardReceived }
