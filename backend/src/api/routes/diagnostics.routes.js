const express = require('express')
const rateLimit = require('express-rate-limit')
const { z } = require('zod')
const db = require('../../storage/postgres')

const router = express.Router()

// Aggressive rate limit because this endpoint is a magnet for misuse:
//   - bots scanning known endpoints can dump random payloads
//   - a buggy desktop client could spam-replay the same crash thousands of
//     times during a tight crash loop
// 5 reports / hour / IP is plenty for legit users (a desktop hitting a real
// crash typically reports once and quits).
const crashLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'rate_limited', message: 'Too many crash reports from your IP. Try again later.' }
})

// Body cap is independent from the global express.json() limit so a single
// crash payload can't sneak in 10 MB of stack traces.
const crashSchema = z.object({
  kind: z.string().min(1).max(64),
  appVersion: z.string().max(32).optional(),
  platform: z.string().max(256).optional(),
  electron: z.string().max(32).optional(),
  node: z.string().max(32).optional(),
  message: z.string().max(2000).optional(),
  stack: z.string().max(20_000).optional(),
  ts: z.string().datetime().optional(),
  extra: z.any().optional()
})

// Batch flavor: takes up to 20 entries at once. The desktop client uses this
// when the user clicks "Send all" on the diagnostic dialog so N crashes
// consume only one rate-limit slot. Server-side cap of 20 is independent
// from the client-side cap so a malicious client can't flood with one
// massive batch.
const crashBatchSchema = z.object({
  entries: z.array(crashSchema).min(1).max(20)
})

async function insertCrash(payload, ip) {
  const result = await db.query(
    `INSERT INTO crash_reports
       (kind, app_version, platform, electron_version, node_version,
        message, stack, extra, reporter_ip, reported_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      payload.kind,
      payload.appVersion || null,
      payload.platform || null,
      payload.electron || null,
      payload.node || null,
      payload.message || null,
      payload.stack || null,
      payload.extra ? JSON.stringify(payload.extra) : null,
      ip || null,
      payload.ts ? new Date(payload.ts) : null
    ]
  )
  return result.rows[0].id
}

router.post('/crash', crashLimiter, express.json({ limit: '64kb' }), async (req, res, next) => {
  try {
    const payload = crashSchema.parse(req.body || {})
    const id = await insertCrash(payload, req.ip)
    return res.status(201).json({ ok: true, id })
  } catch (err) {
    if (err?.issues) {
      return res.status(400).json({ error: 'validation_failed', message: 'Invalid payload', issues: err.issues })
    }
    next(err)
  }
})

// One rate-limit slot covers the whole batch, so a user with N stacked
// crashes can drain them in a single click without hitting 429. The body
// cap is bumped to 1 MB to fit ~20 stacks of 20 KB each.
router.post('/crash-batch', crashLimiter, express.json({ limit: '1mb' }), async (req, res, next) => {
  try {
    const { entries } = crashBatchSchema.parse(req.body || {})
    const results = []
    for (const entry of entries) {
      try {
        const id = await insertCrash(entry, req.ip)
        results.push({ ok: true, id, kind: entry.kind })
      } catch (err) {
        // Per-entry failure shouldn't abort the batch — record and continue.
        results.push({ ok: false, kind: entry.kind, message: err.message || 'insert_failed' })
      }
    }
    const counts = {
      total: results.length,
      sent: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length
    }
    return res.status(201).json({ ok: true, results, counts })
  } catch (err) {
    if (err?.issues) {
      return res.status(400).json({ error: 'validation_failed', message: 'Invalid payload', issues: err.issues })
    }
    next(err)
  }
})

module.exports = router
