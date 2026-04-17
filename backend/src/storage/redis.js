const Redis = require('ioredis')

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: 3,
  lazyConnect: false
})

redis.on('error', (err) => console.error('[redis]', err.message))
redis.on('connect', () => console.log('[redis] connected'))

module.exports = redis
