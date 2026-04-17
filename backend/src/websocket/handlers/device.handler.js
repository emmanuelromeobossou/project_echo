const db = require('../../storage/postgres')

module.exports = function registerDeviceHandlers(io, socket) {
  const { userId, deviceId } = socket.user

  socket.on('device:heartbeat', async () => {
    try {
      await db.query('UPDATE devices SET last_seen = NOW() WHERE id = $1 AND user_id = $2', [deviceId, userId])
    } catch (err) {
      console.error('[ws] device:heartbeat', err)
    }
  })
}
