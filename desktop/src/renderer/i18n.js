;(function () {
  const state = {
    locale: 'en',
    messages: {}
  }

  function resolve(key) {
    const parts = key.split('.')
    let node = state.messages
    for (const part of parts) {
      if (node && typeof node === 'object' && part in node) node = node[part]
      else return null
    }
    return typeof node === 'string' ? node : null
  }

  function t(key, params) {
    let value = resolve(key)
    if (value === null) return key
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        value = value.replaceAll(`{${k}}`, String(v))
      }
    }
    return value
  }

  function apply(root) {
    const scope = root || document
    scope.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n')
      const value = resolve(key)
      if (value !== null) el.textContent = value
    })
    scope.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      const pairs = el.getAttribute('data-i18n-attr').split(';')
      for (const pair of pairs) {
        const [attr, key] = pair.split(':').map((s) => s.trim())
        if (!attr || !key) continue
        const value = resolve(key)
        if (value !== null) el.setAttribute(attr, value)
      }
    })
    document.documentElement.lang = state.locale
  }

  async function boot() {
    if (!window.echo?.i18n) return
    state.locale = await window.echo.i18n.getLocale()
    state.messages = await window.echo.i18n.messages(state.locale)
    apply()
    window.echo.i18n.onChange(async (locale) => {
      state.locale = locale
      state.messages = await window.echo.i18n.messages(locale)
      apply()
      document.dispatchEvent(new CustomEvent('echo:locale-changed', { detail: { locale } }))
    })
  }

  window.echoI18n = {
    t,
    apply,
    getLocale: () => state.locale,
    setLocale: (locale) => window.echo?.i18n?.setLocale(locale),
    ready: boot()
  }
})()
