const { verifyJWT } = require('../../auth/jwt')

module.exports = async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) {
      return res.status(401).json({
        error: 'unauthorized',
        message: req.t ? req.t('errors.unauthorized') : 'Authentication required.'
      })
    }
    const payload = await verifyJWT(token)
    req.user = { userId: payload.userId, deviceId: payload.deviceId }
    next()
  } catch (err) {
    res.status(401).json({
      error: 'unauthorized',
      message: req.t ? req.t('errors.unauthorized') : 'Authentication required.'
    })
  }
}
