const crypto = require('node:crypto')
const store = require('./store')

function getOrCreateKey() {
  let keyBase64 = store.get('encryptionKey')
  if (!keyBase64) {
    keyBase64 = crypto.randomBytes(32).toString('base64')
    store.set('encryptionKey', keyBase64)
  }
  return Buffer.from(keyBase64, 'base64')
}

function encrypt(plaintext) {
  const key = getOrCreateKey()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${iv.toString('base64')}:${ciphertext.toString('base64')}:${tag.toString('base64')}`
}

function decrypt(payload) {
  const [ivB64, dataB64, tagB64] = payload.split(':')
  const key = getOrCreateKey()
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64'))
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'))
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final()
  ])
  return plaintext.toString('utf8')
}

function keyFingerprint() {
  const key = getOrCreateKey()
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 16).toUpperCase().match(/.{1,4}/g).join(' ')
}

function rotateKey() {
  const fresh = crypto.randomBytes(32).toString('base64')
  store.set('encryptionKey', fresh)
  return Buffer.from(fresh, 'base64')
}

module.exports = { encrypt, decrypt, keyFingerprint, rotateKey }
