const listEl = document.getElementById('list')
const sendAllBtn = document.getElementById('sendAll')
const summaryEl = document.getElementById('summary')

const entries = []
const seenIds = new Set()
const sentIds = new Set()

function escape(s) {
  if (s == null) return ''
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ))
}

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
    })
  } catch { return iso }
}

function statusBadge(e) {
  if (e._status === 'sent') {
    return `<span class="status ok">Envoyé · id ${escape(e._id || '')}</span>`
  }
  if (e._status === 'failed') {
    return `<span class="status fail">Échec · ${escape(e._reason || 'inconnu')}</span>`
  }
  return ''
}

function renderEntry(e) {
  return `
    <div class="entry" data-id="${escape(e.id)}">
      <div class="entry-head">
        <span class="kind">${escape(e.kind)}</span>
        <span class="ts">${escape(fmtDate(e.ts))}</span>
      </div>
      <div class="msg">${escape(e.message || '(sans message)')}</div>
      ${e.stack ? `<div class="stack">${escape(e.stack)}</div>` : ''}
      <div class="actions">${statusBadge(e)}</div>
    </div>
  `
}

function rerender() {
  if (entries.length === 0) {
    listEl.innerHTML = '<div class="empty">Aucune erreur récente.</div>'
    sendAllBtn.disabled = true
    sendAllBtn.textContent = 'Envoyer tout'
    summaryEl.textContent = ''
    return
  }
  listEl.innerHTML = entries.map(renderEntry).join('')
  refreshSendButton()
}

function refreshSendButton() {
  const pending = entries.filter((e) => e._status !== 'sent').length
  if (pending === 0) {
    sendAllBtn.disabled = true
    sendAllBtn.textContent = 'Tout envoyé'
    summaryEl.textContent = `${entries.length} erreur(s) · tout envoyé`
  } else {
    sendAllBtn.disabled = false
    sendAllBtn.textContent = `Envoyer tout (${pending})`
    const sent = entries.length - pending
    summaryEl.textContent = sent > 0
      ? `${entries.length} erreur(s) · ${sent} envoyée(s)`
      : `${entries.length} erreur(s)`
  }
}

function pushIfNew(e) {
  if (!e || !e.id) {
    // Fallback dedup key for entries that arrived before we added ids: use
    // ts + kind + first 80 chars of the message to avoid double-rendering.
    e.id = `legacy-${e.ts}-${e.kind}-${(e.message || '').slice(0, 80)}`
  }
  if (seenIds.has(e.id)) return
  seenIds.add(e.id)
  entries.push(e)
}

async function sendAll() {
  const pending = entries.filter((e) => e._status !== 'sent')
  if (pending.length === 0) return

  sendAllBtn.disabled = true
  sendAllBtn.textContent = 'Envoi…'
  summaryEl.textContent = ''

  // Mark all pending entries as sending (used to grey them out if we add a
  // visual cue later); we don't render a per-row spinner today to keep the
  // dialog quiet.
  pending.forEach((e) => { e._status = 'sending' })
  rerender()

  const res = await window.crash.sendAll(pending)
  if (!res.ok) {
    const reason = res.status === 429
      ? 'Trop de rapports envoyés. Réessaie plus tard.'
      : (res.message || 'Échec de l\'envoi.')
    pending.forEach((e) => { e._status = 'failed'; e._reason = reason })
    rerender()
    return
  }

  // Match per-entry results back to local entries by position. The backend
  // preserves array order in `results`.
  const results = Array.isArray(res.results) ? res.results : []
  pending.forEach((entry, i) => {
    const r = results[i]
    if (r && r.ok) {
      entry._status = 'sent'
      entry._id = r.id
      sentIds.add(entry.id)
    } else {
      entry._status = 'failed'
      entry._reason = r?.message || 'inconnu'
    }
  })
  rerender()
}

sendAllBtn.addEventListener('click', sendAll)
document.getElementById('dismiss').addEventListener('click', () => window.crash.dismiss())
document.getElementById('openLog').addEventListener('click', () => window.crash.openLog())

window.crash.onAppend((entry) => {
  pushIfNew(entry)
  rerender()
})

// Initial fill from the in-memory ring buffer.
window.crash.list().then((items) => {
  if (Array.isArray(items)) {
    items.forEach(pushIfNew)
    rerender()
  }
}).catch((err) => {
  listEl.innerHTML = `<div class="empty">Impossible de charger les erreurs : ${escape(err?.message || err)}</div>`
})
