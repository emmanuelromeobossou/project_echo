const body = document.body
const historyEl = document.getElementById('history')
const favoritesEl = document.getElementById('favorites-list')
const devicesEl = document.getElementById('devices-grid')
const searchEl = document.getElementById('search')
const countLabel = document.getElementById('count-label')
const kbdModifier = document.getElementById('kbd-modifier')

let items = []
let activeFilter = 'all'
let selectedId = null
let currentRoute = 'history'

const t = (k, p) => window.echoI18n?.t(k, p) ?? k

const platform = window.echo?.platform || 'darwin'
body.classList.add(`platform-${platform}`)
if (platform !== 'darwin') kbdModifier.textContent = 'Ctrl'

document.querySelectorAll('[data-win-action]').forEach((btn) => {
  btn.addEventListener('click', () => {
    window.echo?.window?.(btn.dataset.winAction)
  })
})

function setView(view) {
  body.classList.remove('view-onboarding', 'view-app')
  body.classList.add(`view-${view}`)
}

async function boot() {
  await window.echoI18n?.ready
  syncLangSwitcher()
  await hydrateTheme()
  const hasToken = await window.echo.hasToken()
  setView(hasToken ? 'app' : 'onboarding')
  if (hasToken) {
    await refresh()
    await hydrateSettings()
  }
}

// --- Onboarding: passwordless email-code flow ---
const authStepEmail = document.getElementById('auth-step-email')
const authStepCode = document.getElementById('auth-step-code')
const authEmailInput = document.getElementById('auth-email')
const authCodeInput = document.getElementById('auth-code')
const authEmailError = document.getElementById('auth-email-error')
const authCodeError = document.getElementById('auth-code-error')
const authEmailEcho = document.getElementById('auth-email-echo')
const authCodeInfo = document.getElementById('auth-code-info')
const btnRequestCode = document.getElementById('btn-request-code')
const btnVerifyCode = document.getElementById('btn-verify-code')
const btnBackEmail = document.getElementById('btn-back-email')
const btnResendCode = document.getElementById('btn-resend-code')
const btnSkip = document.getElementById('btn-skip')

let pendingEmail = null

function showAuthError(el, message) {
  if (!el) return
  if (message) {
    el.textContent = message
    el.hidden = false
  } else {
    el.textContent = ''
    el.hidden = true
  }
}

function gotoAuthStep(step) {
  if (!authStepEmail || !authStepCode) return
  authStepEmail.hidden = step !== 'email'
  authStepCode.hidden = step !== 'code'
  if (step === 'email') {
    showAuthError(authCodeError, null)
    setTimeout(() => authEmailInput?.focus(), 40)
  } else {
    showAuthError(authEmailError, null)
    setTimeout(() => authCodeInput?.focus(), 40)
  }
}

function backendErrorMessage(res, fallbackKey) {
  if (res?.message) return res.message
  if (res?.error) {
    const localized = t(`onboarding.errors.${res.error}`)
    if (localized && localized !== `onboarding.errors.${res.error}`) return localized
  }
  if (res?.status === 0 || res?.error === 'network_error') {
    return t('onboarding.errors.network')
  }
  return t(fallbackKey)
}

function emailLooksValid(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

async function requestCodeFlow({ isResend = false } = {}) {
  showAuthError(authEmailError, null)
  const email = (authEmailInput?.value || '').trim()
  if (!emailLooksValid(email)) {
    showAuthError(authEmailError, t('onboarding.errors.email_invalid'))
    return
  }
  btnRequestCode.disabled = true
  if (btnResendCode) btnResendCode.disabled = true
  try {
    const res = await window.echo.auth.requestCode(email)
    if (!res?.ok) {
      const target = isResend ? authCodeError : authEmailError
      showAuthError(target, backendErrorMessage(res, 'onboarding.errors.request_failed'))
      return
    }
    pendingEmail = email
    if (authEmailEcho) authEmailEcho.textContent = email
    if (authCodeInfo && res.ttlMinutes) {
      authCodeInfo.textContent = t('onboarding.codeIntroTtl', { minutes: res.ttlMinutes })
    }
    if (authCodeInput) authCodeInput.value = ''
    gotoAuthStep('code')
  } finally {
    btnRequestCode.disabled = false
    if (btnResendCode) btnResendCode.disabled = false
  }
}

async function verifyCodeFlow() {
  showAuthError(authCodeError, null)
  const code = (authCodeInput?.value || '').trim()
  if (!/^\d{6}$/.test(code)) {
    showAuthError(authCodeError, t('onboarding.errors.code_format'))
    return
  }
  if (!pendingEmail) {
    gotoAuthStep('email')
    return
  }
  btnVerifyCode.disabled = true
  try {
    const res = await window.echo.auth.verifyCode({ email: pendingEmail, code })
    if (!res?.ok) {
      showAuthError(authCodeError, backendErrorMessage(res, 'onboarding.errors.verify_failed'))
      return
    }
    setView('app')
    await refresh()
    await hydrateSettings()
  } finally {
    btnVerifyCode.disabled = false
  }
}

btnRequestCode?.addEventListener('click', () => requestCodeFlow())
btnResendCode?.addEventListener('click', () => requestCodeFlow({ isResend: true }))
btnVerifyCode?.addEventListener('click', verifyCodeFlow)
btnBackEmail?.addEventListener('click', () => {
  showAuthError(authCodeError, null)
  gotoAuthStep('email')
})

authEmailInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); requestCodeFlow() }
})
authCodeInput?.addEventListener('input', () => {
  if (!authCodeInput) return
  authCodeInput.value = authCodeInput.value.replace(/\D+/g, '').slice(0, 6)
})
authCodeInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); verifyCodeFlow() }
})

btnSkip?.addEventListener('click', async () => {
  await window.echo.saveToken('anonymous')
  setView('app')
  await refresh()
  await hydrateSettings()
})

document.querySelectorAll('.nav-item').forEach((item) => {
  item.addEventListener('click', (e) => {
    e.preventDefault()
    goRoute(item.dataset.route)
  })
})

// Shortcut buttons that jump to a route
document.querySelectorAll('[data-goto-route]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault()
    goRoute(el.dataset.gotoRoute)
  })
})

function typeIcon(type) {
  switch (type) {
    case 'text': return '≡'
    case 'url':
    case 'link': return '↗'
    case 'image': return '▥'
    case 'file': return '▢'
    default: return '·'
  }
}

function itemHtml(item, { withRemove = true } = {}) {
  const isImage = item.type === 'image' && item.thumbnail
  const name = escapeHtml(item.name || item.preview?.slice(0, 40) || t('history.encrypted'))
  const content = escapeHtml(item.preview || t('history.encrypted'))
  const time = relativeTime(item.timestamp)
  const selected = item.id === selectedId ? ' selected' : ''
  // Use a 1×1 transparent placeholder + data-src so the IntersectionObserver
  // (setupLazyThumbs) can swap the real thumbnail in only when the row is
  // actually visible. Without this, every item's full base64 image lives in
  // the DOM at all times — blowing up renderer RAM on long histories.
  const placeholder = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
  const bodyHtml = isImage
    ? `<div class="item-thumb"><img src="${placeholder}" data-src="${item.thumbnail}" alt="${name}" loading="lazy" /></div>`
    : `<div class="item-content">${content}</div>`
  return `
  <div class="item${selected}" data-id="${item.id}">
    <div class="item-ico">${typeIcon(item.type)}</div>
    <div class="item-body">
      <div class="item-meta">
        <span class="name">${name}</span>
        <span>${time}</span>
      </div>
      ${bodyHtml}
    </div>
    <div class="item-actions">
      <button class="icon-btn fav${item.favorite ? ' active' : ''}" data-act="fav" data-id="${item.id}" title="${t('history.toggleFavorite')}">${item.favorite ? '★' : '☆'}</button>
      ${withRemove ? `<button class="icon-btn" data-act="remove" data-id="${item.id}" title="${t('history.removeItem')}">✕</button>` : ''}
    </div>
  </div>`
}

function render() {
  const needle = (searchEl.value || '').trim().toLowerCase()
  const filterType = activeFilter === 'link' ? 'url' : activeFilter
  let filtered = activeFilter === 'all' ? items : items.filter((i) => i.type === filterType)
  if (needle) {
    filtered = filtered.filter((i) => (i.preview || i.content || '').toLowerCase().includes(needle))
  }

  const countKey = filtered.length > 1 ? 'history.countMany' : 'history.countOne'
  countLabel.textContent = t(countKey, { count: filtered.length })

  if (!filtered.length) {
    historyEl.innerHTML = `<p class="empty">${escapeHtml(t('history.empty'))}</p>`
    return
  }

  historyEl.innerHTML = filtered.map((it) => itemHtml(it)).join('')
  setupLazyThumbs(historyEl)
}

function renderFavorites() {
  const favs = items.filter((it) => it.favorite)
  if (!favs.length) {
    favoritesEl.innerHTML = `<p class="empty">${escapeHtml(t('favorites.empty'))}</p>`
    return
  }
  favoritesEl.innerHTML = favs.map((it) => itemHtml(it, { withRemove: false })).join('')
  setupLazyThumbs(favoritesEl)
}

// One observer per call: each render() rebuilds the DOM via innerHTML, which
// detaches any previously-observed nodes. Observers tied to detached nodes
// are GC'd, so creating a new one is fine — and simpler than tracking which
// nodes are still live.
function setupLazyThumbs(root) {
  if (!('IntersectionObserver' in window)) {
    // Fallback: load everything immediately. Worst case is the pre-fix
    // behavior, but at least nothing breaks on ancient runtimes.
    root.querySelectorAll('img[data-src]').forEach((img) => {
      img.src = img.dataset.src
      img.removeAttribute('data-src')
    })
    return
  }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const img = entry.target
      const src = img.dataset.src
      if (src) {
        img.src = src
        img.removeAttribute('data-src')
      }
      io.unobserve(img)
    }
  }, { root: root, rootMargin: '200px 0px', threshold: 0.01 })

  root.querySelectorAll('img[data-src]').forEach((img) => io.observe(img))
}

// Drop heavy thumbnails on items that are unlikely to be viewed soon, to keep
// the JS heap bounded even with 200 items in history. The first 60 keep their
// full thumbnail; older ones are stripped to a placeholder. The full image
// can still be re-fetched on demand via getItemPlain(id) when the user
// actually opens that item.
const KEEP_FULL_THUMBNAILS = 60
function trimDistantThumbnails() {
  for (let i = KEEP_FULL_THUMBNAILS; i < items.length; i++) {
    if (items[i] && items[i].thumbnail && items[i].thumbnail.length > 200) {
      items[i].thumbnail = null
    }
  }
}

async function renderDevices() {
  const list = await window.echo.listDevices()
  if (!list.length) {
    devicesEl.innerHTML = `<p class="empty">${escapeHtml(t('devices.empty'))}</p>`
    return
  }
  devicesEl.innerHTML = list.map((d) => {
    const ico = d.platform === 'darwin' ? 'laptop_mac'
      : d.platform === 'win32' ? 'desktop_windows'
      : d.platform === 'linux' ? 'computer'
      : d.platform === 'ios' || d.platform === 'android' ? 'smartphone'
      : d.type === 'ios' || d.type === 'android' || d.type?.startsWith('mobile') ? 'smartphone'
      : 'devices'
    const statusClass = d.online ? 'online' : 'offline'
    const statusLabel = d.online ? t('devices.online') : t('devices.offline')
    const tag = d.current ? `<span class="chip-this">${escapeHtml(t('devices.thisDevice'))}</span>` : ''
    return `
      <div class="device-card">
        <div class="device-ico"><span class="material-icon">${ico}</span></div>
        <h3>${escapeHtml(d.name || '—')} ${tag}</h3>
        <div class="device-status ${statusClass}"><span></span><span>${escapeHtml(statusLabel)}</span></div>
        <div class="device-meta">${escapeHtml(relativeTime(d.lastSeen) || '—')}</div>
      </div>`
  }).join('')
}

async function renderSecurity() {
  const info = await window.echo.securityInfo()
  setText('sec-algo', info.algorithm)
  setText('sec-fingerprint', info.keyFingerprint)
  setText('sec-storage', info.keyStorage)
}

async function hydrateSettings() {
  // About
  const info = await window.echo.appInfo()
  setText('about-version', `${info.name} ${info.version}`)
  setText('about-platform', `${info.os} · ${info.arch}`)
  setText('about-engine', `Electron ${info.electron} · Node ${info.node}`)

  // Autostart
  const autoStart = await window.echo.getAutostart()
  const auto = document.getElementById('opt-autostart')
  if (auto) auto.checked = !!autoStart

  // Sync toggles
  const settings = await window.echo.getSettings()
  const autoSync = document.getElementById('opt-autosync')
  const autoCopy = document.getElementById('opt-autocopy')
  if (autoSync) autoSync.checked = settings.autoSync !== false
  if (autoCopy) autoCopy.checked = settings.autoCopy !== false

  // Account
  const hasToken = await window.echo.hasToken()
  const signOut = document.getElementById('btn-signout')
  const signOutSide = document.getElementById('btn-signout-side')
  const status = document.getElementById('acct-status')
  const statusDesc = document.getElementById('acct-status-desc')
  if (hasToken) {
    status.textContent = t('settings.account.statusSignedIn')
    statusDesc.textContent = t('settings.account.statusSignedInDesc')
    if (signOut) signOut.hidden = false
    if (signOutSide) signOutSide.hidden = false
  } else {
    status.textContent = t('settings.account.statusAnonymous')
    statusDesc.textContent = t('settings.account.statusAnonymousDesc')
    if (signOut) signOut.hidden = true
    if (signOutSide) signOutSide.hidden = true
  }

  // Security (lives inside Settings now)
  await renderSecurity()
}

function setText(id, value) {
  const el = document.getElementById(id)
  if (el) el.textContent = value
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function relativeTime(ts) {
  if (!ts) return ''
  const delta = Math.floor((Date.now() - new Date(ts).getTime()) / 1000)
  if (delta < 60) return t('history.justNow')
  if (delta < 3600) return t('history.minutesAgo', { n: Math.floor(delta / 60) })
  if (delta < 86400) return t('history.hoursAgo', { n: Math.floor(delta / 3600) })
  return new Date(ts).toLocaleDateString(window.echoI18n?.getLocale() || 'en')
}

async function refresh() {
  items = (await window.echo.getHistory()) || []
  trimDistantThumbnails()
  render()
  if (currentRoute === 'favorites') renderFavorites()
}

searchEl.addEventListener('input', render)

document.querySelectorAll('.filter').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach((b) => b.classList.toggle('active', b === btn))
    activeFilter = btn.dataset.filter
    render()
  })
})

function attachItemClicks(root) {
  root.addEventListener('click', async (e) => {
    const actBtn = e.target.closest('[data-act]')
    if (actBtn) {
      e.stopPropagation()
      const id = actBtn.dataset.id
      if (actBtn.dataset.act === 'fav') {
        await window.echo.toggleFavorite(id)
        await refresh()
        if (currentRoute === 'favorites') renderFavorites()
      } else if (actBtn.dataset.act === 'remove') {
        await window.echo.removeItem(id)
        await refresh()
      }
      return
    }
    const target = e.target.closest('.item')
    if (!target) return
    selectedId = target.dataset.id
    render()
    if (currentRoute === 'favorites') renderFavorites()
    openPreview(target.dataset.id)
  })
}
attachItemClicks(historyEl)
attachItemClicks(favoritesEl)

window.echo.onNewItem((item) => {
  items.unshift(item)
  if (items.length > 200) items.pop()
  trimDistantThumbnails()
  render()
  if (currentRoute === 'favorites') renderFavorites()
})

window.echo.onItemUpdated?.((item) => {
  const idx = items.findIndex((i) => i.id === item.id)
  if (idx >= 0) {
    items[idx] = { ...items[idx], ...item }
    render()
    if (currentRoute === 'favorites') renderFavorites()
  }
})

window.echo.onHistoryCleared?.(() => {
  items = []
  render()
  renderFavorites()
})

function goRoute(route) {
  currentRoute = route
  document.querySelectorAll('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.route === route))
  document.querySelectorAll('.route').forEach((r) => r.classList.toggle('route-visible', r.id === `route-${route}`))
  if (route === 'favorites') renderFavorites()
  if (route === 'devices') renderDevices()
  if (route === 'settings') hydrateSettings()
}

function selectSettingsTab(key) {
  document.querySelectorAll('.settings-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === key))
  document.querySelectorAll('.settings-section').forEach((s) => {
    s.hidden = s.dataset.section !== key
  })
  if (key === 'security') renderSecurity()
}

window.echo.onRoute?.((route) => {
  if (!body.classList.contains('view-app')) setView('app')
  goRoute(route)
})

// --- Settings: tab switching ---
document.querySelectorAll('.settings-tab[data-tab]').forEach((tab) => {
  tab.addEventListener('click', (e) => {
    e.preventDefault()
    selectSettingsTab(tab.dataset.tab)
  })
})

// Privacy → "Ouvrir Sécurité" shortcut. Security is now a tab inside Settings,
// not its own route, so this just flips the active tab.
document.querySelectorAll('[data-goto-tab]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault()
    selectSettingsTab(el.dataset.gotoTab)
  })
})

// --- Theme ---
async function hydrateTheme() {
  const theme = await window.echo.getTheme?.()
  applyThemeClass(theme)
  document.querySelectorAll('#theme-switch [data-theme]').forEach((b) => {
    b.classList.toggle('active', b.dataset.theme === theme)
  })
}
function applyThemeClass(theme) {
  body.classList.remove('theme-light', 'theme-dark', 'theme-system')
  body.classList.add(`theme-${theme || 'system'}`)
}
document.querySelectorAll('#theme-switch [data-theme]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const next = btn.dataset.theme
    await window.echo.setTheme(next)
    applyThemeClass(next)
    document.querySelectorAll('#theme-switch [data-theme]').forEach((b) => {
      b.classList.toggle('active', b === btn)
    })
  })
})

// --- Autostart ---
document.getElementById('opt-autostart')?.addEventListener('change', async (e) => {
  const wanted = e.target.checked
  const res = await window.echo.setAutostart(wanted)
  if (res && res.ok === false) {
    e.target.checked = !!res.value
    const msg = res.reason === 'dev-unsigned'
      ? t('settings.general.autostartDevOnly')
      : t('settings.general.autostartFailed')
    alert(msg)
  }
})

// --- Sync toggles ---
document.getElementById('opt-autosync')?.addEventListener('change', async (e) => {
  await window.echo.updateSettings({ autoSync: e.target.checked })
})
document.getElementById('opt-autocopy')?.addEventListener('change', async (e) => {
  await window.echo.updateSettings({ autoCopy: e.target.checked })
})

// --- Clear history ---
document.getElementById('btn-clear-history')?.addEventListener('click', async () => {
  if (!confirm(t('settings.sync.clearHistoryConfirm'))) return
  await window.echo.clearHistory()
  items = []
  render()
  renderFavorites()
})

// --- Rotate key ---
document.getElementById('btn-rotate-key')?.addEventListener('click', async () => {
  if (!confirm(t('security.rotateConfirm'))) return
  await window.echo.rotateKey()
  await refresh()
  await renderSecurity()
})

// --- Sign out --- (two entry points: Settings → Compte, and sidebar foot)
async function signOut() {
  if (!confirm(t('settings.account.signOutConfirm'))) return
  await window.echo.clearToken()
  await window.echo.clearHistory()
  setView('onboarding')
}
document.getElementById('btn-signout')?.addEventListener('click', signOut)
document.getElementById('btn-signout-side')?.addEventListener('click', signOut)

// --- Language switcher ---
function syncLangSwitcher() {
  const current = window.echoI18n?.getLocale()
  document.querySelectorAll('#lang-switch [data-locale]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.locale === current)
  })
}

document.querySelectorAll('#lang-switch [data-locale]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    await window.echoI18n?.setLocale(btn.dataset.locale)
  })
})

document.addEventListener('echo:locale-changed', () => {
  syncLangSwitcher()
  render()
  if (currentRoute === 'favorites') renderFavorites()
  if (currentRoute === 'devices') renderDevices()
  if (currentRoute === 'settings') hydrateSettings()
})

// --- Preview modal ---
const previewModal = document.getElementById('preview-modal')
const previewBody = document.getElementById('preview-body')
const previewIcon = document.getElementById('preview-icon')
const previewName = document.getElementById('preview-name')
const previewMeta = document.getElementById('preview-meta')
const previewCopy = document.getElementById('preview-copy')
const previewFav = document.getElementById('preview-fav')
const previewRemove = document.getElementById('preview-remove')
let previewItemId = null

function closePreview() {
  previewModal.hidden = true
  previewItemId = null
  previewBody.innerHTML = ''
}

async function openPreview(id) {
  const item = items.find((i) => i.id === id)
  if (!item) return
  previewItemId = id
  const data = await window.echo.getItemPlain(id)
  const iconMap = { text: 'notes', url: 'link', link: 'link', image: 'image', file: 'folder' }
  previewIcon.textContent = iconMap[item.type] || 'description'
  previewName.textContent = item.name || t(`history.filters.${item.type === 'url' ? 'link' : item.type}`) || item.type
  previewMeta.textContent = `${relativeTime(item.timestamp)} · ${item.device || ''}`.trim().replace(/·\s*$/, '')
  previewFav.textContent = item.favorite ? t('preview.unfavorite') : t('preview.favorite')

  if (!data || data.plain == null) {
    previewBody.innerHTML = `<p class="empty">${escapeHtml(t('history.encrypted'))}</p>`
  } else if (item.type === 'image') {
    const meta = item.metadata || {}
    const size = meta.width && meta.height ? ` · ${meta.width}×${meta.height}` : ''
    previewMeta.textContent = `${previewMeta.textContent}${size}`
    previewBody.innerHTML = `<img src="${data.plain}" alt="${escapeHtml(previewName.textContent)}" />`
  } else if (item.type === 'url' || item.type === 'link') {
    const safe = escapeHtml(data.plain)
    previewBody.innerHTML = `<pre>${safe}</pre><a class="link-open" href="#" id="preview-open-url">${escapeHtml(t('preview.openLink'))}</a>`
    document.getElementById('preview-open-url').addEventListener('click', (e) => {
      e.preventDefault()
      window.echo.openExternal(data.plain)
    })
  } else {
    previewBody.innerHTML = `<pre>${escapeHtml(data.plain)}</pre>`
  }

  previewModal.hidden = false
}

document.querySelectorAll('[data-modal-close]').forEach((el) => {
  el.addEventListener('click', closePreview)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !previewModal.hidden) closePreview()
})

previewCopy.addEventListener('click', async () => {
  if (!previewItemId) return
  const ok = await window.echo.copyItem(previewItemId)
  previewCopy.textContent = ok ? t('preview.copied') : t('preview.copyFailed')
  setTimeout(() => { previewCopy.textContent = t('preview.copy') }, 1400)
})

previewFav.addEventListener('click', async () => {
  if (!previewItemId) return
  await window.echo.toggleFavorite(previewItemId)
  await refresh()
  const item = items.find((i) => i.id === previewItemId)
  previewFav.textContent = item?.favorite ? t('preview.unfavorite') : t('preview.favorite')
  if (currentRoute === 'favorites') renderFavorites()
})

previewRemove.addEventListener('click', async () => {
  if (!previewItemId) return
  await window.echo.removeItem(previewItemId)
  await refresh()
  closePreview()
})

boot()
