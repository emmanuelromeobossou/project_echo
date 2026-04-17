const express = require('express')
const auth = require('../middleware/auth.middleware')
const db = require('../../storage/postgres')

const router = express.Router()

router.get('/', auth, async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT id, name, type, os, last_seen, is_trusted, created_at FROM devices WHERE user_id = $1 ORDER BY last_seen DESC NULLS LAST',
      [req.user.userId]
    )
    res.json(result.rows)
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', auth, async (req, res, next) => {
  try {
    await db.query('DELETE FROM devices WHERE id = $1 AND user_id = $2', [req.params.id, req.user.userId])
    res.json({ ok: true })
  } catch (err) {
    next(err)
  }
})

module.exports = router
