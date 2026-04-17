const express = require('express')
const bcrypt = require('bcrypt')
const { z } = require('zod')
const { v4: uuid } = require('uuid')
const db = require('../../storage/postgres')
const { signJWT } = require('../../auth/jwt')

const router = express.Router()

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().optional(),
  device: z.object({
    name: z.string(),
    type: z.enum(['desktop', 'ios', 'android', 'web']),
    os: z.string().optional(),
    fingerprint: z.string()
  })
})

router.post('/register', async (req, res, next) => {
  try {
    const { email, password, name, device } = registerSchema.parse(req.body)
    const hash = await bcrypt.hash(password, 12)

    const userResult = await db.query(
      'INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id',
      [email, hash, name || null]
    )
    const userId = userResult.rows[0].id

    const deviceResult = await db.query(
      `INSERT INTO devices (user_id, name, type, os, device_fingerprint, last_seen)
       VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING id`,
      [userId, device.name, device.type, device.os || null, device.fingerprint]
    )
    const deviceId = deviceResult.rows[0].id

    const token = signJWT({ userId, deviceId })
    res.status(201).json({ token, userId, deviceId })
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'email_taken', message: req.t('errors.email_taken') })
    }
    next(err)
  }
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
  device: z.object({
    name: z.string(),
    type: z.enum(['desktop', 'ios', 'android', 'web']),
    os: z.string().optional(),
    fingerprint: z.string()
  })
})

router.post('/login', async (req, res, next) => {
  try {
    const { email, password, device } = loginSchema.parse(req.body)
    const result = await db.query('SELECT id, password_hash FROM users WHERE email = $1', [email])
    if (!result.rows.length) return res.status(401).json({ error: 'invalid_credentials', message: req.t('errors.invalid_credentials') })

    const user = result.rows[0]
    const ok = await bcrypt.compare(password, user.password_hash || '')
    if (!ok) return res.status(401).json({ error: 'invalid_credentials', message: req.t('errors.invalid_credentials') })

    const upsert = await db.query(
      `INSERT INTO devices (user_id, name, type, os, device_fingerprint, last_seen)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (device_fingerprint)
       DO UPDATE SET last_seen = NOW(), name = EXCLUDED.name
       RETURNING id`,
      [user.id, device.name, device.type, device.os || null, device.fingerprint]
    )
    const deviceId = upsert.rows[0].id

    const token = signJWT({ userId: user.id, deviceId })
    res.json({ token, userId: user.id, deviceId })
  } catch (err) {
    next(err)
  }
})

module.exports = router
