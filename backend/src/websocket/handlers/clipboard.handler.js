const { v4: uuid } = require('uuid')
const redis = require('../../storage/redis')
const db = require('../../storage/postgres')

const DEFAULT_TTL = 86400 // 24h
const HISTORY_SIZE = 50

module.exports = function registerClipboardHandlers(io, socket) {
  const { userId, deviceId } = socket.user

  socket.on('clipboard:push', async (data, ack) => {
    try {
      const item = {
        id: uuid(),
        userId,
        deviceId,
        type: data.type,
        content: data.content,
        metadata: data.metadata || {},
        timestamp: Date.now(),
        ttl: data.ttl || DEFAULT_TTL
      }

      await Promise.all([
        redis.setex(`clip:${item.id}`, item.ttl, JSON.stringify(item)),
        db.query(
          `INSERT INTO clipboard_items
             (id, user_id, device_id, type, content_encrypted, metadata, expires_at)
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW() + ($7::int * INTERVAL '1 second'))`,
          [
            item.id,
            userId,
            deviceId,
            item.type,
            item.content,
            JSON.stringify(item.metadata),
            item.ttl
          ]
        )
      ])
      await redis.lpush(`history:${userId}`, item.id)
      await redis.ltrim(`history:${userId}`, 0, HISTORY_SIZE - 1)

      socket.to(`user:${userId}`).emit('clipboard:receive', item)
      ack?.({ ok: true, id: item.id })
    } catch (err) {
      console.error('[ws] clipboard:push', err)
      ack?.({ ok: false, error: 'push_failed' })
    }
  })

  socket.on('clipboard:history', async (_payload, ack) => {
    try {
      const ids = await redis.lrange(`history:${userId}`, 0, HISTORY_SIZE - 1)
      if (ids.length) {
        const raw = await redis.mget(ids.map((id) => `clip:${id}`))
        const items = raw.filter(Boolean).map((s) => JSON.parse(s))
        if (items.length) return ack?.(items)
      }
      // Redis empty or expired → fall back to Postgres (persistent store).
      const { rows } = await db.query(
        `SELECT id, device_id, type, content_encrypted, metadata,
                EXTRACT(EPOCH FROM created_at) * 1000 AS timestamp,
                GREATEST(0, EXTRACT(EPOCH FROM (expires_at - NOW())))::int AS ttl
           FROM clipboard_items
          WHERE user_id = $1 AND (expires_at IS NULL OR expires_at > NOW())
          ORDER BY created_at DESC
          LIMIT $2`,
        [userId, HISTORY_SIZE]
      )
      const items = rows.map((r) => ({
        id: r.id,
        userId,
        deviceId: r.device_id,
        type: r.type,
        content: r.content_encrypted,
        metadata: r.metadata || {},
        timestamp: Number(r.timestamp),
        ttl: r.ttl
      }))
      ack?.(items)
    } catch (err) {
      console.error('[ws] clipboard:history', err)
      ack?.([])
    }
  })

  socket.on('clipboard:delete', async ({ id }, ack) => {
    try {
      await Promise.all([
        redis.del(`clip:${id}`),
        redis.lrem(`history:${userId}`, 1, id),
        db.query('DELETE FROM clipboard_items WHERE id = $1 AND user_id = $2', [id, userId])
      ])
      io.to(`user:${userId}`).emit('clipboard:deleted', { id })
      ack?.({ ok: true })
    } catch (err) {
      console.error('[ws] clipboard:delete', err)
      ack?.({ ok: false })
    }
  })
}
