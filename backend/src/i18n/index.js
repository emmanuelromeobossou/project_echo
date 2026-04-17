const fs = require('node:fs')
const path = require('node:path')

const SUPPORTED = ['en', 'fr']
const FALLBACK = 'en'

const catalog = {}
for (const loc of SUPPORTED) {
  const raw = fs.readFileSync(path.join(__dirname, `${loc}.json`), 'utf8')
  catalog[loc] = JSON.parse(raw)
}

function parseAcceptLanguage(header) {
  if (!header) return null
  const parts = String(header).split(',')
  for (const part of parts) {
    const tag = part.trim().split(';')[0].trim().toLowerCase()
    if (!tag) continue
    const short = tag.slice(0, 2)
    if (SUPPORTED.includes(short)) return short
  }
  return null
}

function resolveLocale(input) {
  if (!input) return null
  const short = String(input).slice(0, 2).toLowerCase()
  return SUPPORTED.includes(short) ? short : null
}

function lookup(locale, key) {
  const parts = key.split('.')
  let node = catalog[locale]
  for (const part of parts) {
    if (node && typeof node === 'object' && part in node) node = node[part]
    else return null
  }
  return typeof node === 'string' ? node : null
}

function t(key, locale, params) {
  let value = lookup(locale, key)
  if (value === null) value = lookup(FALLBACK, key)
  if (value === null) return key
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      value = value.replaceAll(`{${k}}`, String(v))
    }
  }
  return value
}

module.exports = {
  SUPPORTED,
  FALLBACK,
  parseAcceptLanguage,
  resolveLocale,
  t
}
