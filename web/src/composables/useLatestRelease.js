import { ref, computed, onMounted } from 'vue'

const OWNER = import.meta.env.VITE_RELEASE_OWNER || ''
const REPO = import.meta.env.VITE_RELEASE_REPO || 'echo-releases'

// Shared module-level promise so every consumer (latest + changelog) triggers
// at most one GitHub API call per page load.
let cachedPromise = null
let cachedList = null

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


function mapRelease(r) {
  return {
    version: r.tag_name || r.name || '',
    name: r.name || r.tag_name || '',
    body: r.body || '',
    publishedAt: r.published_at || null,
    htmlUrl: r.html_url || `https://github.com/${OWNER}/${REPO}/releases`,
    prerelease: !!r.prerelease,
    assets: pickAssets(r.assets)
  }
}

function loadAll() {
  if (cachedPromise) return cachedPromise
  if (!OWNER) {
    cachedPromise = Promise.reject(new Error('not-configured'))
    return cachedPromise
  }
  cachedPromise = fetch(
    `https://api.github.com/repos/${OWNER}/${REPO}/releases?per_page=30`,
    { headers: { Accept: 'application/vnd.github+json' } }
  )
    .then((res) => {
      if (!res.ok) throw new Error(`GitHub API ${res.status}`)
      return res.json()
    })
    .then((data) => {
      cachedList = (Array.isArray(data) ? data : [])
        .filter((r) => !r.draft)
        .map(mapRelease)
      return cachedList
    })
    .catch((err) => {
      // Reset so a retry on the next mount can try again.
      cachedPromise = null
      throw err
    })
  return cachedPromise
}

export function useLatestRelease() {
  const loading = ref(!cachedList)
  const error = ref(null)
  const release = ref(cachedList?.find((r) => !r.prerelease) || cachedList?.[0] || null)
  const fallbackUrl = computed(() =>
    OWNER ? `https://github.com/${OWNER}/${REPO}/releases/latest` : '#'
  )

  async function load() {
    try {
      const list = await loadAll()
      release.value = list.find((r) => !r.prerelease) || list[0] || null
    } catch (err) {
      error.value = err.message || 'fetch-failed'
    } finally {
      loading.value = false
    }
  }

  onMounted(load)

  return { release, loading, error, fallbackUrl, reload: load }
}

export function useAllReleases() {
  const loading = ref(!cachedList)
  const error = ref(null)
  const releases = ref(cachedList || [])
  const fallbackUrl = computed(() =>
    OWNER ? `https://github.com/${OWNER}/${REPO}/releases` : '#'
  )

  async function load() {
    try {
      releases.value = await loadAll()
    } catch (err) {
      error.value = err.message || 'fetch-failed'
    } finally {
      loading.value = false
    }
  }

  onMounted(load)

  return { releases, loading, error, fallbackUrl, reload: load }
}
