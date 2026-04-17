const express = require('express')
const auth = require('../middleware/auth.middleware')
const redis = require('../../storage/redis')

const router = express.Router()

router.get('/history', auth, async (req, res, next) => {
  try {
    const ids = await redis.lrange(`history:${req.user.userId}`, 0, 49)
    if (!ids.length) return res.json([])
    const raw = await redis.mget(ids.map((id) => `clip:${id}`))
    const items = raw.filter(Boolean).map((s) => JSON.parse(s))
    res.json(items)
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', auth, async (req, res, next) => {
  try {
    await redis.del(`clip:${req.params.id}`)
    await redis.lrem(`history:${req.user.userId}`, 1, req.params.id)
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

module.exports = router
