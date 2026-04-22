const { clipboard, nativeImage } = require('electron')
const crypto = require('node:crypto')
const { encrypt, decrypt, encryptBuffer, decryptBuffer } = require('./encryption')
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

function backendBaseUrl() {
  return process.env.ECHO_API_URL || process.env.ECHO_WS_URL || 'http://localhost:3000'
}

// Upload encrypted binary to the backend /api/upload endpoint. The raw bytes
// are AES-GCM encrypted client-side first, so the object at rest in MinIO is
// unreadable without the per-user key.
async function uploadEncryptedBlob(buffer, { filename, mimeType }) {
  const token = store.get('token')
  if (!token || token === 'anonymous') throw new Error('no-token')

  const encrypted = encryptBuffer(buffer)
  const form = new FormData()
  const blob = new Blob([encrypted], { type: 'application/octet-stream' })
  form.append('file', blob, filename)

  const res = await fetch(`${backendBaseUrl()}/api/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form
  })
  if (!res.ok) throw new Error(`upload failed (${res.status})`)
  const data = await res.json()
  return { fileUrl: data.url, fileKey: data.key, fileSize: encrypted.length, mimeType }
}

async function fetchAndDecryptBlob(fileUrl) {
  const res = await fetch(fileUrl)
  if (!res.ok) throw new Error(`download failed (${res.status})`)
  const encrypted = Buffer.from(await res.arrayBuffer())
  return decryptBuffer(encrypted)
}

function startClipboardWatcher(cb) {
  onChangeCb = cb
  interval = setInterval(async () => {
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
        const pngBuffer = image.toPNG()
        const { width, height } = image.getSize()
        const metadata = { width, height }
        const thumbnail = image.toDataURL()
        try {
          const uploaded = await uploadEncryptedBlob(pngBuffer, {
            filename: `clip-${Date.now()}.png.enc`,
            mimeType: 'image/png'
          })
          onChangeCb?.({
            type: 'image',
            content: null,
            fileUrl: uploaded.fileUrl,
            fileKey: uploaded.fileKey,
            fileSize: uploaded.fileSize,
            mimeType: uploaded.mimeType,
            metadata,
            thumbnail
          })
        } catch (err) {
          console.error('[clipboard] image upload failed:', err.message)
          // Offline or no token → fall back to inline encrypted data URL so the
          // local history still sees it. The backend push path will be skipped.
          onChangeCb?.({
            type: 'image',
            content: encrypt(thumbnail),
            metadata,
            thumbnail
          })
        }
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

async function onClipboardReceived(item) {
  const { autoCopy = true } = store.get('settings', {})
  const enriched = { ...item }
  try {
    if (item.type === 'text' || item.type === 'url') {
      const plaintext = decrypt(item.content)
      if (autoCopy) {
        clipboard.writeText(plaintext)
        lastText = plaintext
      }
      return enriched
    }
    if (item.type === 'image') {
      let pngBuffer = null
      if (item.fileUrl) {
        pngBuffer = await fetchAndDecryptBlob(item.fileUrl)
      } else if (item.content) {
        const plain = decrypt(item.content)
        enriched.thumbnail = plain
        if (autoCopy) {
          const img = nativeImage.createFromDataURL(plain)
          clipboard.writeImage(img)
          lastImageHash = hashImage(img)
        }
        return enriched
      }
      if (pngBuffer) {
        const img = nativeImage.createFromBuffer(pngBuffer)
        enriched.thumbnail = `data:${item.mimeType || 'image/png'};base64,${pngBuffer.toString('base64')}`
        if (autoCopy) {
          clipboard.writeImage(img)
          lastImageHash = hashImage(img)
        }
      }
      return enriched
    }
  } catch (err) {
    console.error('[clipboard] apply received failed:', err.message)
  }
  return enriched
}

module.exports = {
  startClipboardWatcher,
  stopClipboardWatcher,
  onClipboardReceived,
  fetchAndDecryptBlob
}
