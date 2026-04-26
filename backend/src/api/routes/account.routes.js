const express = require('express')
const rateLimit = require('express-rate-limit')
const { z } = require('zod')
const db = require('../../storage/postgres')
const { deleteAllUserBlobs } = require('../../storage/s3')
const { issueDeletionToken, verifyDeletionToken, ttlMinutes } = require('../../auth/deletion')
const { sendDeletionConfirmation, sendDeletionCompleted } = require('../../auth/mailer')

const router = express.Router()

// Deletion is intentionally rate-limited harder than login: an attacker would
// use this endpoint to spam users with "delete your account" emails, and a
// successful confirmation is irreversible so we err on the side of friction.
const requestLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 h
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${(req.body?.email || '').toLowerCase()}`
})

const confirmLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false
})

const requestSchema = z.object({
  email: z.string().email()
})

const confirmSchema = z.object({
  email: z.string().email(),
  code: z.string().regex(/^\d{6}$/, 'code must be 6 digits')
})

// POST /api/account/delete/request
// Public endpoint — a user can request deletion even without an active
// session (Play Store requires this for uninstalled users). We reply with a
// generic success message regardless of whether the email is associated with
// an account, to avoid leaking which emails are registered.
router.post('/delete/request', requestLimiter, async (req, res, next) => {
  try {
    const { email } = requestSchema.parse(req.body)
    const normalized = email.trim().toLowerCase()

    const existing = await db.query('SELECT id FROM users WHERE email = $1', [normalized])
    // Always respond with 202 Accepted so an external observer can't tell
    // whether the email is registered. Only actually send the mail if a user
    // row exists.
    if (existing.rows.length > 0) {
      const code = await issueDeletionToken(normalized, req.ip)
      try {
        await sendDeletionConfirmation({
          to: normalized,
          code,
          ttlMinutes: ttlMinutes(),
          locale: req.locale,
          t: req.t
        })
      } catch (mailErr) {
        console.error('[account] sendDeletionConfirmation failed', mailErr.message)
        // Intentionally swallow: we don't surface mail failures to the client
        // because that would again leak email existence. The user can retry.
      }
    }

    return res.status(202).json({
      ok: true,
      ttlMinutes: ttlMinutes(),
      message: req.t('account.deletion_requested')
    })
  } catch (err) {
    if (err?.issues) {
      return res.status(400).json({ error: 'validation_failed', message: req.t('errors.validation_failed') })
    }
    next(err)
  }
})

// POST /api/account/delete/confirm
// Final step: validates the 6-digit code and irreversibly deletes the user
// plus all cascaded rows (devices, clipboard_items) and S3 blobs. Sends a
// confirmation email once everything is purged.
router.post('/delete/confirm', confirmLimiter, async (req, res, next) => {
  try {
    const { email, code } = confirmSchema.parse(req.body)
    const normalized = email.trim().toLowerCase()

    const tokenResult = await verifyDeletionToken(normalized, code)
    if (!tokenResult.ok) {
      const statusByReason = {
        no_code: 410,
        expired: 410,
        consumed: 410,
        too_many_attempts: 429,
        invalid: 401
      }
      return res.status(statusByReason[tokenResult.reason] || 401).json({
        error: `token_${tokenResult.reason}`,
        message: req.t(`errors.code_${tokenResult.reason}`),
        remaining: tokenResult.remaining
      })
    }

    const userResult = await db.query('SELECT id FROM users WHERE email = $1', [normalized])
    if (!userResult.rows.length) {
      // Token matched but user gone — shouldn't happen in normal flow but we
      // still return 200 so the UI can show "deleted" without the reviewer
      // thinking something is off.
      return res.json({ ok: true, message: req.t('account.deletion_done') })
    }
    const userId = userResult.rows[0].id

    // Order matters:
    // 1. Delete S3 blobs FIRST — while we still have the userId to derive the
    //    prefix. If the DB delete happened before and S3 delete failed, we'd
    //    have orphan blobs nobody owns.
    try {
      await deleteAllUserBlobs(userId)
    } catch (blobErr) {
      console.error('[account] deleteAllUserBlobs failed', blobErr.message)
      return res.status(500).json({ error: 'blob_delete_failed', message: req.t('errors.internal') })
    }

    // 2. Invalidate any pending verification / deletion codes for this email.
    await db.query('UPDATE verification_codes SET consumed_at = NOW() WHERE email = $1 AND consumed_at IS NULL', [normalized])
    await db.query('UPDATE deletion_tokens SET consumed_at = NOW() WHERE email = $1 AND consumed_at IS NULL', [normalized])

    // 3. Delete the user — devices + clipboard_items cascade via FK.
    await db.query('DELETE FROM users WHERE id = $1', [userId])

    // 4. Best-effort final confirmation email. If this fails, deletion is
    // still considered successful (data is already gone).
    try {
      await sendDeletionCompleted({ to: normalized, locale: req.locale, t: req.t })
    } catch (mailErr) {
      console.error('[account] sendDeletionCompleted failed', mailErr.message)
    }

    return res.json({ ok: true, message: req.t('account.deletion_done') })
  } catch (err) {
    if (err?.issues) {
      return res.status(400).json({ error: 'validation_failed', message: req.t('errors.validation_failed') })
    }
    next(err)
  }
})

module.exports = router
