const i18n = require('../../i18n')

module.exports = function localeMiddleware(req, res, next) {
  const fromQuery = i18n.resolveLocale(req.query?.lang)
  const fromHeader = i18n.parseAcceptLanguage(req.headers['accept-language'])
  const locale = fromQuery || fromHeader || i18n.FALLBACK

  req.locale = locale
  req.t = (key, params) => i18n.t(key, locale, params)
  res.setHeader('Content-Language', locale)
  next()
}
