const fs = require('node:fs')
const path = require('node:path')
const { app } = require('electron')

const store = require('./store')

const SUPPORTED = ['fr', 'en']
const FALLBACK = 'en'
const localesDir = path.join(__dirname, '..', 'renderer', 'i18n')

const catalog = {}
for (const loc of SUPPORTED) {
  const raw = fs.readFileSync(path.join(localesDir, `${loc}.json`), 'utf8')
  catalog[loc] = JSON.parse(raw)
}

function detectSystemLocale() {
  const sys = (app.getLocale() || '').slice(0, 2).toLowerCase()
  return SUPPORTED.includes(sys) ? sys : FALLBACK
}

let current = store.get('locale')
if (!SUPPORTED.includes(current)) {
  current = detectSystemLocale()
  store.set('locale', current)
}

const listeners = new Set()

function getLocale() {
  return current
}

function setLocale(locale) {
  if (!SUPPORTED.includes(locale) || locale === current) return current
  current = locale
  store.set('locale', current)
  for (const cb of listeners) cb(current)
  return current
}

function onChange(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

function resolveKey(locale, key) {
  const parts = key.split('.')
  let node = catalog[locale]
  for (const part of parts) {
    if (node && typeof node === 'object' && part in node) node = node[part]
    else return null
  }
  return typeof node === 'string' ? node : null
}

function t(key, params) {
  let value = resolveKey(current, key)
  if (value === null) value = resolveKey(FALLBACK, key)
  if (value === null) return key
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      value = value.replaceAll(`{${k}}`, String(v))
    }
  }
  return value
}

function messages(locale) {
  return catalog[locale] || catalog[FALLBACK]
}

module.exports = {
  SUPPORTED,
  FALLBACK,
  getLocale,
  setLocale,
  onChange,
  t,
  messages
}
