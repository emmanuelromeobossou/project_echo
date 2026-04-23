import { ref, computed, onMounted } from 'vue'

const OWNER = import.meta.env.VITE_RELEASE_OWNER || ''
const REPO = import.meta.env.VITE_RELEASE_REPO || 'echo-releases'

// One module-level cache so every DownloadView mount hits the API at most once
// per page load. Resets on hard refresh.
let cached = null

function pickAssets(assets) {
  const out = {
    macDmg: null,
    macZip: null,
    winInstaller: null,
    winPortable: null,
    linuxAppImage: null,
    linuxDeb: null
  }
  for (const a of assets || []) {
    const n = a.name.toLowerCase()
    const url = a.browser_download_url
    if (n.endsWith('.dmg')) out.macDmg = url
    else if (n.endsWith('-mac.zip') || (n.endsWith('.zip') && n.includes('mac'))) out.macZip = url
    else if (n.endsWith('.exe') && n.includes('portable')) out.winPortable = url
    else if (n.endsWith('.exe')) out.winInstaller = url
    else if (n.endsWith('.appimage')) out.linuxAppImage = url
    else if (n.endsWith('.deb')) out.linuxDeb = url
  }
  return out
}

export function useLatestRelease() {
  const loading = ref(!cached)
  const error = ref(null)
  const release = ref(cached)

  async function load() {
    if (cached) { release.value = cached; loading.value = false; return }
    if (!OWNER) {
      // No mirror repo configured at build time — keep UI functional but
      // downloads will fall back to hrefs pointing at the GitHub releases
      // page, which the caller can handle.
      error.value = 'not-configured'
      loading.value = false
      return
    }
    try {
      const res = await fetch(
        `https://api.github.com/repos/${OWNER}/${REPO}/releases/latest`,
        { headers: { Accept: 'application/vnd.github+json' } }
      )
      if (!res.ok) throw new Error(`GitHub API ${res.status}`)
      const data = await res.json()
      const payload = {
        version: data.tag_name || data.name || '',
        name: data.name || data.tag_name || '',
        publishedAt: data.published_at || null,
        htmlUrl: data.html_url || `https://github.com/${OWNER}/${REPO}/releases/latest`,
        assets: pickAssets(data.assets)
      }
      cached = payload
      release.value = payload
    } catch (err) {
      error.value = err.message || 'fetch-failed'
    } finally {
      loading.value = false
    }
  }

  onMounted(load)

  const fallbackUrl = computed(() =>
    OWNER ? `https://github.com/${OWNER}/${REPO}/releases/latest` : '#'
  )

  return { release, loading, error, fallbackUrl, reload: load }
}
