const crypto = require('node:crypto')
const bcrypt = require('bcrypt')
const db = require('../storage/postgres')

function generateCode() {
  const n = crypto.randomInt(0, 1_000_000)
  return n.toString().padStart(6, '0')
}

function ttlMinutes() {
  return Number(process.env.DELETION_TOKEN_TTL_MINUTES || 30)
}

function maxAttempts() {
  return Number(process.env.DELETION_TOKEN_MAX_ATTEMPTS || 5)
}

async function issueDeletionToken(email, requestedIp) {
  const normalized = String(email).trim().toLowerCase()
  const code = generateCode()
  const hash = await bcrypt.hash(code, 10)
  const ttl = ttlMinutes()

  // Any outstanding deletion code for this email becomes invalid the moment a
  // new one is issued — prevents a replay with an older code.
  await db.query(
    `UPDATE deletion_tokens
        SET consumed_at = NOW()
      WHERE email = $1 AND consumed_at IS NULL`,
    [normalized]
  )

  await db.query(
    `INSERT INTO deletion_tokens (email, code_hash, expires_at, requested_ip)
     VALUES ($1, $2, NOW() + INTERVAL '${ttl} minutes', $3)`,
    [normalized, hash, requestedIp || null]
  )

  return code
}

async function verifyDeletionToken(email, code) {
  const normalized = String(email).trim().toLowerCase()
  const result = await db.query(
    `SELECT id, code_hash, expires_at, attempts, consumed_at
       FROM deletion_tokens
      WHERE email = $1
      ORDER BY created_at DESC
      LIMIT 1`,
    [normalized]
  )
  if (!result.rows.length) return { ok: false, reason: 'no_code' }
  const row = result.rows[0]

  if (row.consumed_at) return { ok: false, reason: 'consumed' }
  if (new Date(row.expires_at).getTime() < Date.now()) return { ok: false, reason: 'expired' }
  if (row.attempts >= maxAttempts()) return { ok: false, reason: 'too_many_attempts' }

  const match = await bcrypt.compare(String(code).trim(), row.code_hash)
  if (!match) {
    await db.query('UPDATE deletion_tokens SET attempts = attempts + 1 WHERE id = $1', [row.id])
    const remaining = Math.max(0, maxAttempts() - (row.attempts + 1))
    return { ok: false, reason: 'invalid', remaining }
  }

  await db.query('UPDATE deletion_tokens SET consumed_at = NOW() WHERE id = $1', [row.id])
  return { ok: true }
}

module.exports = { issueDeletionToken, verifyDeletionToken, ttlMinutes }
