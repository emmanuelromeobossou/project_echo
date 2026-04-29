const { clipboard, nativeImage } = require('electron')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { encrypt, decrypt, encryptBuffer, decryptBuffer } = require('./encryption')
const store = require('./store')

const IMAGE_EXT_TO_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
  '.heic': 'image/heic',
  '.tiff': 'image/tiff',
  '.tif': 'image/tiff'
}

let lastText = ''
let lastImageHash = ''
let interval = null
let onChangeCb = null
let pendingImage = null
let pendingImageId = null
let imageDebounceTimer = null
const IMAGE_DEBOUNCE_MS = 800

function hashBuffer(buf) {
  return crypto.createHash('sha1').update(buf).digest('hex')
}

// macOS Finder file copies put a file:// URL on the clipboard. `readImage()`
// only returns the generic QuickLook type icon, not the actual bytes — so we
// read the file ourselves to recover the real image. Non-image files on the
// clipboard short-circuit to null so we don't ingest the icon by mistake.
function readImageFromClipboard() {
  if (process.platform === 'darwin') {
    try {
      const fileUrl = clipboard.read('public.file-url')
      if (fileUrl && fileUrl.startsWith('file://')) {
        const filePath = decodeURIComponent(fileUrl.slice('file://'.length)).replace(/\0+$/, '')
        const ext = path.extname(filePath).toLowerCase()
        const mimeType = IMAGE_EXT_TO_MIME[ext]
        if (!mimeType) return null
        if (fs.existsSync(filePath)) {
          const bytes = fs.readFileSync(filePath)
          const img = nativeImage.createFromBuffer(bytes)
          if (!img.isEmpty()) {
            return {
              image: img,
              bytes,
              mimeType,
              filename: path.basename(filePath)
            }
          }
        }
      }
    } catch { /* fall through to readImage */ }
  }
  const image = clipboard.readImage()
  if (image.isEmpty()) return null
  return {
    image,
    bytes: image.toPNG(),
    mimeType: 'image/png',
    filename: null
  }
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

async function finalizeImageUpload() {
  imageDebounceTimer = null
  const snapshot = pendingImage
  const id = pendingImageId
  pendingImage = null
  pendingImageId = null
  if (!snapshot || !id) return

  const ext = snapshot.mimeType === 'image/jpeg' ? '.jpg'
    : snapshot.mimeType === 'image/gif' ? '.gif'
    : snapshot.mimeType === 'image/webp' ? '.webp'
    : '.png'

  try {
    const uploaded = await uploadEncryptedBlob(snapshot.bytes, {
      filename: `clip-${Date.now()}${ext}.enc`,
      mimeType: snapshot.mimeType
    })
    onChangeCb?.({
      id,
      type: 'image',
      content: null,
      fileUrl: uploaded.fileUrl,
      fileKey: uploaded.fileKey,
      fileSize: uploaded.fileSize,
      mimeType: uploaded.mimeType,
      name: snapshot.filename,
      metadata: snapshot.metadata,
      thumbnail: snapshot.thumbnail,
      replaces: id
    })
  } catch (err) {
    console.error('[clipboard] image upload failed:', err.message)
    // Offline or no token → fall back to inline encrypted data URL so the
    // local history still holds the image. The backend push path is skipped
    // because the item carries `content` instead of fileUrl.
    onChangeCb?.({
      id,
      type: 'image',
      content: encrypt(snapshot.thumbnail),
      name: snapshot.filename,
      metadata: snapshot.metadata,
      thumbnail: snapshot.thumbnail,
      replaces: id
    })
  }
}

function startClipboardWatcher(cb) {
  onChangeCb = cb
  interval = setInterval(() => {
    // Check image FIRST: browsers/Finder often expose both an image and
    // companion text (URL, filename) in the clipboard at the same time. If we
    // read text first we'd never reach the image branch for those copies.
    const captured = readImageFromClipboard()
    if (captured) {
      const h = hashBuffer(captured.bytes)
      if (h !== lastImageHash) {
        lastImageHash = h
        const { width, height } = captured.image.getSize()
        const metadata = { width, height }
        // Build the data URL from the source bytes so JPG/GIF stay in their
        // native format — `image.toDataURL()` forces PNG re-encoding.
        const thumbnail = `data:${captured.mimeType};base64,${captured.bytes.toString('base64')}`

        // macOS resolves a Finder file copy in stages: first the generic type
        // icon, then the QuickLook preview, then the actual image bytes. Each
        // representation has a different hash so we see several "new" images
        // for one real copy event. We coalesce them: the first captured
        // thumbnail fills the UI immediately, and each subsequent version
        // replaces it in place until the clipboard settles.
        const isRefinement = pendingImageId != null
        if (!isRefinement) {
          pendingImageId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        }
        pendingImage = {
          bytes: captured.bytes,
          mimeType: captured.mimeType,
          filename: captured.filename,
          thumbnail,
          metadata
        }

        // Swallow the companion filename/URL from the text channel so it
        // doesn't show up as a separate "text" history entry.
        lastText = clipboard.readText() || lastText

        onChangeCb?.({
          id: pendingImageId,
          type: 'image',
          content: null,
          name: captured.filename,
          metadata,
          thumbnail,
          pending: true
        })

        if (imageDebounceTimer) clearTimeout(imageDebounceTimer)
        imageDebounceTimer = setTimeout(finalizeImageUpload, IMAGE_DEBOUNCE_MS)
        return
      }
    }

    const currentText = clipboard.readText()
    if (currentText && currentText !== lastText) {
      lastText = currentText
      onChangeCb?.({
        type: isUrl(currentText) ? 'url' : 'text',
        content: encrypt(currentText),
        metadata: {}
      })
    }
  }, 500)
}

function stopClipboardWatcher() {
  if (interval) {
    clearInterval(interval)
    interval = null
  }
  if (imageDebounceTimer) {
    clearTimeout(imageDebounceTimer)
    imageDebounceTimer = null
  }
  pendingImage = null
  pendingImageId = null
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
          lastImageHash = hashBuffer(img.toPNG())
        }
        return enriched
      }
      if (pngBuffer) {
        const img = nativeImage.createFromBuffer(pngBuffer)
        enriched.thumbnail = `data:${item.mimeType || 'image/png'};base64,${pngBuffer.toString('base64')}`
        if (autoCopy) {
          clipboard.writeImage(img)
          // Hash the normalized PNG form so the next watcher tick's re-read
          // matches (readImage always yields PNG via toPNG, regardless of the
          // source bytes' original format).
          lastImageHash = hashBuffer(img.toPNG())
        }
      }
      return enriched
    }
  } catch (err) {
    console.error('[clipboard] apply received failed:', err.message)
  }
  return enriched
}

// Tells the watcher that the *next* clipboard content it observes is one we
// just wrote ourselves (e.g. when the renderer triggers `clipboard:copy-item`
// to re-paste a previously synced item). Without this, the 500 ms polling
// tick re-detects the bytes as a "new" copy event, re-uploads them, and can
// crash the main process if the buffer was already consumed by writeImage.
function suppressNextWrite({ text, imageBytes }) {
  if (typeof text === 'string') lastText = text
  if (imageBytes && imageBytes.length > 0) lastImageHash = hashBuffer(imageBytes)
}

module.exports = {
  startClipboardWatcher,
  stopClipboardWatcher,
  onClipboardReceived,
  fetchAndDecryptBlob,
  suppressNextWrite
}
