const { io } = require('socket.io-client')

let socket = null

function connectWebSocket(token, url = process.env.ECHO_WS_URL || 'http://localhost:3000') {
  socket = io(url, {
    transports: ['websocket'],
    auth: { token },
    reconnection: true,
    reconnectionDelay: 1000
  })

  socket.on('connect', () => console.log('[ws] connected'))
  socket.on('disconnect', () => console.log('[ws] disconnected'))
  socket.on('connect_error', (err) => console.error('[ws] error:', err.message))

  return socket
}

function disconnectWebSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}

function getSocket() {
  return socket
}

module.exports = { connectWebSocket, disconnectWebSocket, getSocket }
