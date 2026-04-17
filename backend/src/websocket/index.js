const { Server } = require('socket.io')
const { verifyJWT } = require('../auth/jwt')
const registerClipboardHandlers = require('./handlers/clipboard.handler')
const registerDeviceHandlers = require('./handlers/device.handler')

function setupWebSocket(httpServer, { allowedOrigins }) {
  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins.length ? allowedOrigins : true, credentials: true },
    maxHttpBufferSize: 10 * 1024 * 1024 // 10MB
  })

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token
      if (!token) return next(new Error('Missing token'))
      const payload = await verifyJWT(token)
      socket.user = { userId: payload.userId, deviceId: payload.deviceId }
      next()
    } catch (err) {
      next(new Error('Unauthorized'))
    }
  })

  io.on('connection', (socket) => {
    const { userId, deviceId } = socket.user
    socket.join(`user:${userId}`)
    console.log(`[ws] connect user=${userId} device=${deviceId}`)

    registerClipboardHandlers(io, socket)
    registerDeviceHandlers(io, socket)

    socket.on('disconnect', () => {
      console.log(`[ws] disconnect user=${userId} device=${deviceId}`)
    })
  })

  return io
}

module.exports = { setupWebSocket }
