const { v4: uuid } = require('uuid')
const redis = require('../../storage/redis')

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

      await redis.setex(`clip:${item.id}`, item.ttl, JSON.stringify(item))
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
      if (!ids.length) return ack?.([])
      const raw = await redis.mget(ids.map((id) => `clip:${id}`))
      const items = raw.filter(Boolean).map((s) => JSON.parse(s))
      ack?.(items)
    } catch (err) {
      console.error('[ws] clipboard:history', err)
      ack?.([])
    }
  })

  socket.on('clipboard:delete', async ({ id }, ack) => {
    try {
      await redis.del(`clip:${id}`)
      await redis.lrem(`history:${userId}`, 1, id)
      io.to(`user:${userId}`).emit('clipboard:deleted', { id })
      ack?.({ ok: true })
    } catch (err) {
      ack?.({ ok: false })
    }
  })
}
