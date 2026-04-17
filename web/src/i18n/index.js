import { createI18n } from 'vue-i18n'
import fr from './locales/fr.json'
import en from './locales/en.json'

export const SUPPORTED_LOCALES = ['fr', 'en']
export const FALLBACK_LOCALE = 'en'
const STORAGE_KEY = 'echo.locale'

function detectLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && SUPPORTED_LOCALES.includes(saved)) return saved
  } catch {
    /* SSR or storage disabled */
  }
  const nav = (typeof navigator !== 'undefined' && (navigator.language || navigator.userLanguage)) || ''
  const short = nav.slice(0, 2).toLowerCase()
  return SUPPORTED_LOCALES.includes(short) ? short : FALLBACK_LOCALE
}

export const i18n = createI18n({
  legacy: false,
  locale: detectLocale(),
  fallbackLocale: FALLBACK_LOCALE,
  messages: { fr, en }
})

export function setLocale(locale) {
  if (!SUPPORTED_LOCALES.includes(locale)) return
  i18n.global.locale.value = locale
  try {
    localStorage.setItem(STORAGE_KEY, locale)
    document.documentElement.lang = locale
  } catch {
    /* storage disabled */
  }
}
