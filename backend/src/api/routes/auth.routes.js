const express = require('express')
const rateLimit = require('express-rate-limit')
const { z } = require('zod')
const db = require('../../storage/postgres')
const { signJWT } = require('../../auth/jwt')
const { issueCode, verifyCode, ttlMinutes } = require('../../auth/codes')
const { sendVerificationCode } = require('../../auth/mailer')

const router = express.Router()

const requestCodeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${(req.body?.email || '').toLowerCase()}`
})

const verifyCodeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false
})

const requestSchema = z.object({
  email: z.string().email()
})

const verifySchema = z.object({
  email: z.string().email(),
  code: z.string().regex(/^\d{6}$/, 'code must be 6 digits'),
  device: z.object({
    name: z.string().min(1),
    type: z.enum(['desktop', 'ios', 'android', 'web']),
    os: z.string().optional(),
    fingerprint: z.string().min(1)
  })
})

router.post('/request-code', requestCodeLimiter, async (req, res, next) => {
  try {
    const { email } = requestSchema.parse(req.body)
    const normalized = email.trim().toLowerCase()

    // Upsert user (unverified if new)
    const existing = await db.query('SELECT id, email_verified_at FROM users WHERE email = $1', [normalized])
    let isNew = false
    if (!existing.rows.length) {
      await db.query('INSERT INTO users (email) VALUES ($1)', [normalized])
      isNew = true
    }

    const code = await issueCode(normalized, req.ip)

    try {
      await sendVerificationCode({ to: normalized, code, locale: req.locale, t: req.t })
    } catch (mailErr) {
      console.error('[auth] sendMail failed', mailErr.message)
      return res.status(502).json({
        error: 'mail_send_failed',
        message: req.t('errors.mail_send_failed')
      })
    }

    res.json({
      ok: true,
      isNewAccount: isNew,
      ttlMinutes: ttlMinutes(),
      message: req.t(isNew ? 'auth.code_sent_new' : 'auth.code_sent_existing')
    })
  } catch (err) {
    if (err?.issues) {
      return res.status(400).json({ error: 'validation_failed', message: req.t('errors.validation_failed') })
    }
    next(err)
  }
})

router.post('/verify-code', verifyCodeLimiter, async (req, res, next) => {
  try {
    const { email, code, device } = verifySchema.parse(req.body)
    const normalized = email.trim().toLowerCase()

    const result = await verifyCode(normalized, code)
    if (!result.ok) {
      const statusByReason = {
        no_code: 410,
        expired: 410,
        consumed: 410,
        too_many_attempts: 429,
        invalid: 401
      }
      return res.status(statusByReason[result.reason] || 401).json({
        error: `code_${result.reason}`,
        message: req.t(`errors.code_${result.reason}`),
        remaining: result.remaining
      })
    }

    // Mark user as verified + upsert device
    const userResult = await db.query(
      `UPDATE users SET email_verified_at = COALESCE(email_verified_at, NOW()), updated_at = NOW()
         WHERE email = $1 RETURNING id, email_verified_at`,
      [normalized]
    )
    if (!userResult.rows.length) {
      return res.status(404).json({ error: 'user_not_found', message: req.t('errors.not_found') })
    }
    const userId = userResult.rows[0].id

    const upsert = await db.query(
      `INSERT INTO devices (user_id, name, type, os, device_fingerprint, last_seen)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (device_fingerprint)
       DO UPDATE SET last_seen = NOW(), name = EXCLUDED.name, user_id = EXCLUDED.user_id
       RETURNING id`,
      [userId, device.name, device.type, device.os || null, device.fingerprint]
    )
    const deviceId = upsert.rows[0].id

    const token = signJWT({ userId, deviceId })
    res.json({ token, userId, deviceId })
  } catch (err) {
    if (err?.issues) {
      return res.status(400).json({ error: 'validation_failed', message: req.t('errors.validation_failed') })
    }
    next(err)
  }
})

module.exports = router
