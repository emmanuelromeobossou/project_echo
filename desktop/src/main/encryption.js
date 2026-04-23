const crypto = require('node:crypto')
const store = require('./store')

// Fixed app-wide pepper baked into both desktop and mobile. Changing this is a
// breaking change — all previously-encrypted items become unreadable. Derived
// keys are scoped by userId so two accounts on the same device never share a
// key.
const APP_PEPPER = 'echo:clipboard:v1:pbkdf2-sha256'
const PBKDF2_ITERATIONS = 100000

// The active key is derived from the logged-in user's JWT when available.
// Falling back to a device-local random key keeps the offline / anonymous
// path working — but that key can never decrypt anything a peer sent.
let derivedKey = null
let derivedKeyUserId = null

function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length < 2) return null
  try {
    const pad = '='.repeat((4 - (parts[1].length % 4)) % 4)
    const json = Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('utf8')
    return JSON.parse(json)
  } catch {
    return null
  }
}

function deriveKeyForUser(userId) {
  return crypto.pbkdf2Sync(
    String(userId),
    APP_PEPPER,
    PBKDF2_ITERATIONS,
    32,
    'sha256'
  )
}

function setActiveToken(token) {
  const payload = decodeJwtPayload(token)
  const userId = payload?.userId || payload?.sub
  if (!userId) {
    derivedKey = null
    derivedKeyUserId = null
    return false
  }
  if (derivedKeyUserId === String(userId) && derivedKey) return true
  derivedKey = deriveKeyForUser(userId)
  derivedKeyUserId = String(userId)
  console.log(`[encryption] active key derived for userId=${userId} fp=${keyFingerprint()}`)
  return true
}

function clearActiveToken() {
  derivedKey = null
  derivedKeyUserId = null
}

function getOrCreateKey() {
  if (derivedKey) return derivedKey
  let keyBase64 = store.get('encryptionKey')
  if (!keyBase64) {
    keyBase64 = crypto.randomBytes(32).toString('base64')
    store.set('encryptionKey', keyBase64)
  }
  return Buffer.from(keyBase64, 'base64')
}

// Wire format: `base64(iv):base64(ciphertext || tag)` — 2 parts, tag appended
// to ciphertext. Matches the mobile Encrypter package's on-the-wire layout so
// peer-sent items are decryptable on the other platform.
function encrypt(plaintext) {
  const key = getOrCreateKey()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  const combined = Buffer.concat([ciphertext, tag])
  return `${iv.toString('base64')}:${combined.toString('base64')}`
}

function decrypt(payload) {
  const parts = payload.split(':')
  const key = getOrCreateKey()

  let iv
  let ciphertext
  let tag
  if (parts.length === 2) {
    // Canonical 2-part format (desktop + mobile after the alignment fix).
    iv = Buffer.from(parts[0], 'base64')
    const combined = Buffer.from(parts[1], 'base64')
    ciphertext = combined.subarray(0, combined.length - 16)
    tag = combined.subarray(combined.length - 16)
  } else if (parts.length === 3) {
    // Legacy desktop 3-part format: iv:ciphertext:tag. Kept so previously
    // stored local history items remain readable after the upgrade.
    iv = Buffer.from(parts[0], 'base64')
    ciphertext = Buffer.from(parts[1], 'base64')
    tag = Buffer.from(parts[2], 'base64')
  } else {
    throw new Error(`invalid ciphertext format (${parts.length} parts)`)
  }

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(tag)
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()])
  return plaintext.toString('utf8')
}

// Encrypt arbitrary bytes (images, files) into a single binary blob
// layout: [12-byte IV][ciphertext][16-byte GCM tag]. Returned as a Buffer
// ready to upload as-is to object storage.
function encryptBuffer(buffer) {
  const key = getOrCreateKey()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const ciphertext = Buffer.concat([cipher.update(buffer), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, ciphertext, tag])
}

function decryptBuffer(blob) {
  const buffer = Buffer.isBuffer(blob) ? blob : Buffer.from(blob)
  const iv = buffer.subarray(0, 12)
  const tag = buffer.subarray(buffer.length - 16)
  const ciphertext = buffer.subarray(12, buffer.length - 16)
  const key = getOrCreateKey()
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(ciphertext), decipher.final()])
}

function keyFingerprint() {
  const key = getOrCreateKey()
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 16).toUpperCase().match(/.{1,4}/g).join(' ')
}

function rotateKey() {
  // Only rotates the local-random fallback key; the per-user derived key is
  // tied to userId and cannot be "rotated" without renaming the user.
  const fresh = crypto.randomBytes(32).toString('base64')
  store.set('encryptionKey', fresh)
  return Buffer.from(fresh, 'base64')
}

module.exports = {
  encrypt,
  decrypt,
  encryptBuffer,
  decryptBuffer,
  keyFingerprint,
  rotateKey,
  setActiveToken,
  clearActiveToken
}
