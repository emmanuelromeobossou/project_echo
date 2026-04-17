const i18n = require('../../i18n')

module.exports = function errorHandler(err, req, res, _next) {
  console.error('[api:error]', err)
  const status = err.status || 500
  const code = err.code || 'internal_error'
  const locale = req.locale || i18n.FALLBACK
  res.status(status).json({
    error: code,
    message: i18n.t(`errors.${code}`, locale)
  })
}
