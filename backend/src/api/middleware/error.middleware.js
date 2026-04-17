module.exports = function errorHandler(err, _req, res, _next) {
  console.error('[api:error]', err)
  const status = err.status || 500
  res.status(status).json({
    error: err.code || 'internal_error',
    message: process.env.NODE_ENV === 'production' ? undefined : err.message
  })
}
