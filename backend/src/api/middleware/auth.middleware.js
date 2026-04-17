const { verifyJWT } = require('../../auth/jwt')

module.exports = async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) return res.status(401).json({ error: 'missing_token' })
    const payload = await verifyJWT(token)
    req.user = { userId: payload.userId, deviceId: payload.deviceId }
    next()
  } catch (err) {
    res.status(401).json({ error: 'invalid_token' })
  }
}
