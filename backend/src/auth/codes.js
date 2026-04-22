const crypto = require('node:crypto')
const bcrypt = require('bcrypt')
const db = require('../storage/postgres')

function generateCode() {
  // 6-digit numeric, zero-padded
  const n = crypto.randomInt(0, 1_000_000)
  return n.toString().padStart(6, '0')
}

function ttlMinutes() {
  return Number(process.env.AUTH_CODE_TTL_MINUTES || 10)
}

function maxAttempts() {
  return Number(process.env.AUTH_CODE_MAX_ATTEMPTS || 5)
}

async function issueCode(email, requestedIp) {
  const normalized = String(email).trim().toLowerCase()
  const code = generateCode()
  const hash = await bcrypt.hash(code, 10)
  const ttl = ttlMinutes()

  // Invalidate previous unused codes for this email
  await db.query(
    `UPDATE verification_codes
       SET consumed_at = NOW()
     WHERE email = $1 AND consumed_at IS NULL`,
    [normalized]
  )

  await db.query(
    `INSERT INTO verification_codes (email, code_hash, expires_at, requested_ip)
     VALUES ($1, $2, NOW() + INTERVAL '${ttl} minutes', $3)`,
    [normalized, hash, requestedIp || null]
  )

  return code
}

async function verifyCode(email, code) {
  const normalized = String(email).trim().toLowerCase()
  const result = await db.query(
    `SELECT id, code_hash, expires_at, attempts, consumed_at
       FROM verification_codes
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
    await db.query('UPDATE verification_codes SET attempts = attempts + 1 WHERE id = $1', [row.id])
    const remaining = Math.max(0, maxAttempts() - (row.attempts + 1))
    return { ok: false, reason: 'invalid', remaining }
  }

  await db.query('UPDATE verification_codes SET consumed_at = NOW() WHERE id = $1', [row.id])
  return { ok: true }
}

module.exports = { issueCode, verifyCode, ttlMinutes }
