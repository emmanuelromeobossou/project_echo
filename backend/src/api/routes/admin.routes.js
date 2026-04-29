const express = require('express')
const rateLimit = require('express-rate-limit')
const { z } = require('zod')
const adminMiddleware = require('../middleware/admin.middleware')
const { sendBetaInvitation } = require('../../auth/mailer')

const router = express.Router()

// 30 batches / 15 minutes / IP. Each batch is capped at 200 emails server-side
// so one approved admin can't accidentally trigger thousands of mails on a
// click.
const notifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false
})

const notifySchema = z.object({
  emails: z.array(z.string().email()).min(1).max(200),
  optInUrl: z.string().url().optional()
})

// POST /api/admin/waitlist/notify-batch
//
// Admin (validated by adminMiddleware via Supabase JWT + email allowlist)
// triggers a batch of beta invitation emails. The waitlist itself lives in
// Supabase — this endpoint is intentionally stateless: it just sends mails.
// The admin UI is responsible for updating notified_at in Supabase after the
// response arrives.
router.post('/waitlist/notify-batch', adminMiddleware, notifyLimiter, async (req, res, next) => {
  try {
    const { emails, optInUrl } = notifySchema.parse(req.body)
    const seen = new Set()
    const sent = []
    const failed = []

    for (const raw of emails) {
      const email = raw.trim().toLowerCase()
      if (seen.has(email)) continue
      seen.add(email)

      try {
        await sendBetaInvitation({
          to: email,
          optInUrl: optInUrl || process.env.BETA_OPT_IN_URL,
          locale: req.locale,
          t: req.t
        })
        sent.push(email)
      } catch (err) {
        console.error('[admin] sendBetaInvitation failed', email, err.message)
        failed.push({ email, reason: err.message || 'send_failed' })
      }
    }

    return res.json({
      ok: true,
      sent,
      failed,
      counts: { sent: sent.length, failed: failed.length, total: seen.size }
    })
  } catch (err) {
    if (err?.issues) {
      return res.status(400).json({
        error: 'validation_failed',
        message: req.t('errors.validation_failed'),
        issues: err.issues
      })
    }
    next(err)
  }
})

module.exports = router
