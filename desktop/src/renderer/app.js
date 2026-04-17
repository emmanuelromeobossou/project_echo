const historyEl = document.getElementById('history')
const searchEl = document.getElementById('search')
const refreshEl = document.getElementById('refresh')

let items = []

function render(filter = '') {
  const needle = filter.trim().toLowerCase()
  const filtered = needle
    ? items.filter((i) => (i.preview || i.content || '').toLowerCase().includes(needle))
    : items

  if (!filtered.length) {
    historyEl.innerHTML = '<p class="empty">Aucun élément synchronisé pour le moment.</p>'
    return
  }

  historyEl.innerHTML = filtered
    .map(
      (item) => `
      <article class="item" data-id="${item.id}">
        <div class="item-meta">
          <span>${item.type}</span>
          <span>${new Date(item.timestamp).toLocaleTimeString()}</span>
        </div>
        <div class="item-content">${escapeHtml(item.preview || '(chiffré)')}</div>
      </article>`
    )
    .join('')
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

async function refresh() {
  items = await window.echo.getHistory()
  render(searchEl.value)
}

searchEl.addEventListener('input', () => render(searchEl.value))
refreshEl.addEventListener('click', refresh)

window.echo.onNewItem((item) => {
  items.unshift(item)
  if (items.length > 200) items.pop()
  render(searchEl.value)
})

refresh()
