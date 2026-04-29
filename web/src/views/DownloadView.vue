<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { marked } from 'marked'
import { useLatestRelease, useAllReleases } from '@/composables/useLatestRelease.js'
import WaitlistSignup from '@/components/WaitlistSignup.vue'

const { t, locale } = useI18n()
const { release, loading, fallbackUrl } = useLatestRelease()
const { releases: allReleases, loading: loadingAll, error: errorAll, fallbackUrl: allFallbackUrl } = useAllReleases()

// marked v12 is synchronous by default, which is what we want for a computed.
// We trust the body because it comes from a repo the user controls; no
// sanitizer needed for a self-authored changelog.
marked.setOptions({ gfm: true, breaks: true })

function formatDate(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString(locale.value, { day: 'numeric', month: 'long', year: 'numeric' })
  } catch {
    return iso
  }
}

const timeline = computed(() => {
  if (!allReleases.value?.length) {
    // Fallback placeholder while the first release isn't cut yet or the mirror
    // repo is unreachable — keeps the page from looking empty.
    return [{
      version: 'v0.1.0',
      date: t('download.release.v010Date'),
      title: t('download.release.v010Title'),
      bodyHtml: '',
      htmlUrl: allFallbackUrl.value,
      assets: {},
      latest: true,
      placeholder: true
    }]
  }
  return allReleases.value.map((r, i) => ({
    version: r.version,
    date: formatDate(r.publishedAt),
    title: r.name && r.name !== r.version ? r.name : r.version,
    bodyHtml: r.body ? marked.parse(r.body) : '',
    htmlUrl: r.htmlUrl,
    assets: r.assets,
    latest: i === 0,
    placeholder: false
  }))
})

const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''

const displayVersion = computed(() => release.value?.version || 'v0.1.0')

const detected = computed(() => {
  const v = displayVersion.value
  if (/Mac/i.test(ua)) return { key: 'macos', icon: 'laptop_mac', requirement: `Version ${v} · macOS 12+` }
  if (/Windows/i.test(ua)) return { key: 'windows', icon: 'desktop_windows', requirement: `Version ${v} · Windows 10+` }
  if (/Linux/i.test(ua)) return { key: 'linux', icon: 'terminal', requirement: `Version ${v} · Ubuntu 20.04+` }
  if (/iPhone|iPad/i.test(ua)) return { key: 'ios', icon: 'phone_iphone', requirement: 'iOS 15+' }
  if (/Android/i.test(ua)) return { key: 'android', icon: 'android', requirement: 'Android 10+' }
  return { key: 'device', icon: 'devices', requirement: t('download.req.osValue') }
})

const detectedName = computed(() => t(`download.platforms.${detected.value.key}`))
const detectedCta = computed(() => t(`download.cta.${detected.value.key === 'device' ? 'generic' : detected.value.key}`))

// Primary CTA URL for the detected platform. Falls back to the releases page
// when either the mirror is not yet configured or the detected OS has no
// asset (mobile: iOS/Android links to App Store / Play Store instead).
const detectedUrl = computed(() => {
  const a = release.value?.assets
  if (!a) return fallbackUrl.value
  if (detected.value.key === 'macos') return a.macDmg || a.macZip || fallbackUrl.value
  if (detected.value.key === 'windows') return a.winInstaller || a.winPortable || fallbackUrl.value
  if (detected.value.key === 'linux') return a.linuxAppImage || a.linuxDeb || fallbackUrl.value
  return fallbackUrl.value
})

const macUrl = computed(() => release.value?.assets?.macDmg || release.value?.assets?.macZip || fallbackUrl.value)
const winUrl = computed(() => release.value?.assets?.winInstaller || release.value?.assets?.winPortable || fallbackUrl.value)
const linuxDebUrl = computed(() => release.value?.assets?.linuxDeb || fallbackUrl.value)
const linuxAppImageUrl = computed(() => release.value?.assets?.linuxAppImage || fallbackUrl.value)

</script>

<template>
  <main class="flex-grow pt-4 pb-24 px-6 md:px-12 lg:px-24 max-w-screen-2xl mx-auto w-full">
    <section class="mb-32 relative">
      <div class="absolute -top-32 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/10 blur-[120px] rounded-full pointer-events-none"></div>

      <div class="flex flex-col lg:flex-row gap-16 items-center">
        <div class="flex-1 space-y-8 z-10">
          <div class="inline-flex items-center gap-2 bg-secondary-container text-on-secondary-container px-4 py-1.5 rounded-full text-sm font-medium">
            <span class="material-symbols-outlined text-[18px]">{{ detected.icon }}</span>
            {{ $t('download.detected', { platform: detectedName }) }}
          </div>
          <h1 class="text-5xl lg:text-7xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-white to-zinc-500 font-headline">
            {{ $t('download.title') }}
          </h1>
          <p class="text-xl text-on-surface-variant leading-relaxed max-w-xl font-body">
            {{ $t('download.lead') }}
          </p>
          <div class="flex flex-col sm:flex-row gap-4 items-start sm:items-center pt-4">
            <a
              :href="detectedUrl"
              :aria-disabled="loading"
              class="bg-gradient-to-br from-primary to-primary-container text-white px-8 py-4 rounded-xl font-semibold text-lg flex items-center justify-center gap-3 hover:scale-[1.02] transition-transform shadow-[0_0_30px_rgba(185,195,255,0.2)]"
              :class="{ 'opacity-60 pointer-events-none': loading }"
            >
              <span class="material-symbols-outlined" style="font-variation-settings: 'FILL' 1;">download</span>
              {{ loading ? $t('download.loading') : detectedCta }}
            </a>
            <p class="text-sm text-on-surface-variant flex items-center gap-2 justify-center sm:justify-start">
              {{ detected.requirement }}
            </p>
          </div>
        </div>

        <div class="flex-1 relative w-full max-w-xl lg:max-w-none ml-auto">
          <div class="absolute inset-0 bg-surface-container-highest rounded-full blur-[100px] opacity-40"></div>
          <div class="relative w-full bg-surface-container-lowest rounded-2xl border border-outline-variant/15 overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] flex flex-col aspect-[4/3]">
            <!-- Title bar -->
            <div class="h-9 bg-surface-container-low border-b border-outline-variant/10 flex items-center px-4 gap-2 shrink-0">
              <div class="flex items-center gap-1.5">
                <div class="w-2.5 h-2.5 rounded-full bg-[#ff5f57]"></div>
                <div class="w-2.5 h-2.5 rounded-full bg-[#febc2e]"></div>
                <div class="w-2.5 h-2.5 rounded-full bg-[#28c840]"></div>
              </div>
              <div class="flex-1 flex items-center justify-center gap-2 text-xs text-on-surface-variant">
                <span class="material-symbols-outlined text-[14px] text-primary">all_inclusive</span>
                <span class="font-semibold tracking-wide">ECHO</span>
              </div>
              <div class="flex items-center gap-1.5 text-xs text-on-surface-variant">
                <span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
                Connected
              </div>
            </div>

            <!-- Body: sidebar + main -->
            <div class="flex-1 flex min-h-0">
              <!-- Sidebar -->
              <aside class="w-[38%] max-w-[220px] bg-surface-container-low/60 border-r border-outline-variant/10 flex flex-col p-3 gap-1">
                <div class="flex items-center gap-2 px-2 py-2 mb-2">
                  <div class="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center">
                    <span class="material-symbols-outlined text-[16px] text-primary">all_inclusive</span>
                  </div>
                  <div class="flex flex-col leading-tight">
                    <span class="text-xs font-bold text-on-surface">echo</span>
                    <span class="text-[9px] uppercase tracking-wider text-tertiary">Connected</span>
                  </div>
                </div>
                <div class="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-primary/15 text-primary">
                  <span class="material-symbols-outlined text-[15px]">history</span>
                  <span class="text-xs font-medium">History</span>
                </div>
                <div class="flex items-center gap-2 px-2.5 py-2 rounded-lg text-on-surface-variant">
                  <span class="material-symbols-outlined text-[15px]">devices</span>
                  <span class="text-xs">Devices</span>
                </div>
                <div class="flex items-center gap-2 px-2.5 py-2 rounded-lg text-on-surface-variant">
                  <span class="material-symbols-outlined text-[15px]">star</span>
                  <span class="text-xs">Favorites</span>
                </div>
                <div class="flex items-center gap-2 px-2.5 py-2 rounded-lg text-on-surface-variant">
                  <span class="material-symbols-outlined text-[15px]">settings</span>
                  <span class="text-xs">Settings</span>
                </div>
                <div class="mt-auto flex flex-col gap-1.5 pt-3 border-t border-outline-variant/10">
                  <div class="bg-gradient-to-br from-primary to-primary-container text-white text-[10px] font-semibold rounded-lg px-3 py-2 text-center">
                    Upgrade to Pro
                  </div>
                  <div class="text-[9px] text-on-surface-variant text-center">Free plan</div>
                </div>
              </aside>

              <!-- Main pane -->
              <div class="flex-1 flex flex-col min-w-0">
                <!-- Search + filters -->
                <div class="p-3 space-y-2 border-b border-outline-variant/10">
                  <div class="h-7 bg-surface-container rounded-lg flex items-center gap-2 px-2.5">
                    <span class="material-symbols-outlined text-[14px] text-on-surface-variant">search</span>
                    <span class="text-[10px] text-on-surface-variant">Search in history...</span>
                  </div>
                  <div class="flex items-center gap-1.5 text-on-surface-variant">
                    <span class="w-5 h-5 rounded-md bg-primary/20 text-primary flex items-center justify-center">
                      <span class="material-symbols-outlined text-[12px]">apps</span>
                    </span>
                    <span class="w-5 h-5 flex items-center justify-center"><span class="material-symbols-outlined text-[12px]">notes</span></span>
                    <span class="w-5 h-5 flex items-center justify-center"><span class="material-symbols-outlined text-[12px]">link</span></span>
                    <span class="w-5 h-5 flex items-center justify-center"><span class="material-symbols-outlined text-[12px]">image</span></span>
                    <span class="w-5 h-5 flex items-center justify-center"><span class="material-symbols-outlined text-[12px]">folder</span></span>
                  </div>
                </div>

                <!-- History list -->
                <div class="flex-1 overflow-hidden flex flex-col">
                  <div class="flex items-center gap-2.5 px-3 py-2.5 border-b border-outline-variant/5 bg-primary/[0.04]">
                    <div class="w-6 h-6 rounded-md bg-surface-container flex items-center justify-center shrink-0">
                      <span class="material-symbols-outlined text-[13px] text-on-surface-variant">drag_indicator</span>
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="text-[10px] font-medium text-on-surface truncate">npm version --prefix desktop 0.2.1</div>
                      <div class="text-[9px] text-on-surface-variant truncate">Command line</div>
                    </div>
                    <div class="text-[9px] text-on-surface-variant shrink-0">just now</div>
                  </div>
                  <div class="flex items-center gap-2.5 px-3 py-2.5 border-b border-outline-variant/5">
                    <div class="w-6 h-6 rounded-md bg-tertiary/20 flex items-center justify-center shrink-0">
                      <span class="material-symbols-outlined text-[13px] text-tertiary">link</span>
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="text-[10px] font-medium text-on-surface truncate">https://echo.app/download</div>
                      <div class="text-[9px] text-on-surface-variant truncate">Shared from MacBook Pro</div>
                    </div>
                    <div class="text-[9px] text-on-surface-variant shrink-0">2m</div>
                  </div>
                  <div class="flex items-center gap-2.5 px-3 py-2.5 border-b border-outline-variant/5">
                    <div class="w-6 h-6 rounded-md bg-primary/20 flex items-center justify-center shrink-0">
                      <span class="material-symbols-outlined text-[13px] text-primary">image</span>
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="text-[10px] font-medium text-on-surface truncate">Screenshot 2026-04-23.png</div>
                      <div class="text-[9px] text-on-surface-variant truncate">1920 × 1200 · iPhone 15</div>
                    </div>
                    <div class="text-[9px] text-on-surface-variant shrink-0">18m</div>
                  </div>
                  <div class="flex items-center gap-2.5 px-3 py-2.5">
                    <div class="w-6 h-6 rounded-md bg-surface-container flex items-center justify-center shrink-0">
                      <span class="material-symbols-outlined text-[13px] text-on-surface-variant">notes</span>
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="text-[10px] font-medium text-on-surface truncate">emmanuelromeobossou@gmail.com</div>
                      <div class="text-[9px] text-on-surface-variant truncate">Text · encrypted</div>
                    </div>
                    <div class="text-[9px] text-on-surface-variant shrink-0">2h</div>
                  </div>
                </div>

                <!-- Status bar -->
                <div class="h-6 border-t border-outline-variant/10 flex items-center justify-between px-3 text-[9px] text-on-surface-variant shrink-0">
                  <div class="flex items-center gap-1.5">
                    <span class="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
                    Connected
                  </div>
                  <div>93 items</div>
                  <div class="text-primary font-semibold">FREE</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="mb-32">
      <h2 class="text-3xl font-bold tracking-tight mb-2 font-headline">{{ $t('download.otherPlatforms') }}</h2>
      <p class="text-on-surface-variant mb-12 font-body text-lg">{{ $t('download.otherLead') }}</p>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div class="bg-surface-container-low rounded-xl p-8 hover:bg-surface-container-high transition-colors duration-300 group flex flex-col justify-between min-h-[240px]">
          <div>
            <div class="flex items-center justify-between mb-6">
              <span class="material-symbols-outlined text-4xl text-on-surface-variant group-hover:text-primary transition-colors">desktop_windows</span>
              <span class="text-sm text-on-surface-variant bg-surface-container px-3 py-1 rounded-full">{{ displayVersion }}</span>
            </div>
            <h3 class="text-xl font-bold mb-2">{{ $t('download.platforms.windows') }}</h3>
            <p class="text-sm text-on-surface-variant">{{ $t('download.windowsDesc') }}</p>
          </div>
          <a :href="winUrl" class="mt-8 text-primary font-medium flex items-center gap-2 group-hover:gap-3 transition-all">
            {{ $t('download.downloadAction') }} <span class="material-symbols-outlined text-sm">arrow_forward</span>
          </a>
        </div>

        <div class="bg-surface-container-low rounded-xl p-8 hover:bg-surface-container-high transition-colors duration-300 group flex flex-col justify-between min-h-[240px]">
          <div>
            <div class="flex items-center justify-between mb-6">
              <span class="material-symbols-outlined text-4xl text-on-surface-variant group-hover:text-primary transition-colors">terminal</span>
              <span class="text-sm text-on-surface-variant bg-surface-container px-3 py-1 rounded-full">{{ displayVersion }}</span>
            </div>
            <h3 class="text-xl font-bold mb-2">{{ $t('download.platforms.linux') }}</h3>
            <p class="text-sm text-on-surface-variant">{{ $t('download.linuxDesc') }}</p>
          </div>
          <div class="mt-8 flex gap-4">
            <a :href="linuxDebUrl" class="text-primary font-medium flex items-center gap-1 hover:text-white transition-colors text-sm">
              .deb <span class="material-symbols-outlined text-xs">download</span>
            </a>
            <a :href="linuxAppImageUrl" class="text-primary font-medium flex items-center gap-1 hover:text-white transition-colors text-sm">
              AppImage <span class="material-symbols-outlined text-xs">download</span>
            </a>
          </div>
        </div>

        <div class="grid grid-rows-2 gap-6 lg:col-span-1 md:col-span-2">
          <div class="bg-surface-container-low rounded-xl p-6 hover:bg-surface-container-high transition-colors duration-300 group flex items-center justify-between">
            <div class="flex items-center gap-4">
              <span class="material-symbols-outlined text-3xl text-on-surface-variant group-hover:text-tertiary transition-colors">phone_iphone</span>
              <div>
                <h3 class="font-bold">{{ $t('download.platforms.ios') }}</h3>
                <p class="text-xs text-on-surface-variant">{{ $t('download.iosDesc') }}</p>
              </div>
            </div>
            <button class="w-10 h-10 rounded-full border border-outline-variant/30 flex items-center justify-center text-on-surface-variant group-hover:border-tertiary group-hover:text-tertiary transition-colors">
              <span class="material-symbols-outlined text-sm">open_in_new</span>
            </button>
          </div>
          <div class="bg-surface-container-low rounded-xl p-6 hover:bg-surface-container-high transition-colors duration-300 group flex items-center justify-between">
            <div class="flex items-center gap-4">
              <span class="material-symbols-outlined text-3xl text-on-surface-variant group-hover:text-tertiary transition-colors">android</span>
              <div>
                <h3 class="font-bold">{{ $t('download.platforms.android') }}</h3>
                <p class="text-xs text-on-surface-variant">{{ $t('download.androidDesc') }}</p>
              </div>
            </div>
            <button class="w-10 h-10 rounded-full border border-outline-variant/30 flex items-center justify-center text-on-surface-variant group-hover:border-tertiary group-hover:text-tertiary transition-colors">
              <span class="material-symbols-outlined text-sm">open_in_new</span>
            </button>
          </div>
        </div>
      </div>

      <div class="mt-12">
        <WaitlistSignup variant="android" />
      </div>
    </section>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-16">
      <div class="lg:col-span-4 space-y-8">
        <div>
          <h3 class="text-2xl font-bold tracking-tight mb-2 font-headline">{{ $t('download.requirementsTitle') }}</h3>
          <p class="text-sm text-on-surface-variant">{{ $t('download.requirementsLead') }}</p>
        </div>
        <div class="bg-surface-container-lowest border border-outline-variant/15 rounded-xl overflow-hidden">
          <table class="w-full text-left text-sm">
            <tbody class="divide-y divide-outline-variant/10">
              <tr>
                <th class="px-6 py-4 font-medium text-on-surface bg-surface/50 w-1/3">{{ $t('download.req.os') }}</th>
                <td class="px-6 py-4 text-on-surface-variant">{{ $t('download.req.osValue') }}</td>
              </tr>
              <tr>
                <th class="px-6 py-4 font-medium text-on-surface bg-surface/50">{{ $t('download.req.memory') }}</th>
                <td class="px-6 py-4 text-on-surface-variant">{{ $t('download.req.memoryValue') }}</td>
              </tr>
              <tr>
                <th class="px-6 py-4 font-medium text-on-surface bg-surface/50">{{ $t('download.req.storage') }}</th>
                <td class="px-6 py-4 text-on-surface-variant">{{ $t('download.req.storageValue') }}</td>
              </tr>
              <tr>
                <th class="px-6 py-4 font-medium text-on-surface bg-surface/50">{{ $t('download.req.network') }}</th>
                <td class="px-6 py-4 text-on-surface-variant">{{ $t('download.req.networkValue') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="lg:col-span-8 space-y-8">
        <div class="flex items-center justify-between border-b border-outline-variant/15 pb-4">
          <h3 class="text-2xl font-bold tracking-tight font-headline">{{ $t('download.historyTitle') }}</h3>
          <a
            class="text-sm text-primary hover:text-primary-fixed-dim transition-colors flex items-center gap-1"
            :href="allFallbackUrl"
            target="_blank"
            rel="noopener"
          >
            {{ $t('download.fullChangelog') }} <span class="material-symbols-outlined text-xs">arrow_forward</span>
          </a>
        </div>

        <div v-if="loadingAll" class="text-sm text-on-surface-variant">{{ $t('download.loading') }}</div>
        <div v-else-if="errorAll && !timeline.length" class="text-sm text-on-surface-variant">
          {{ $t('download.changelogError') }}
        </div>

        <div v-else class="space-y-12">
          <div v-for="r in timeline" :key="r.version" class="relative pl-8 md:pl-0">
            <div class="md:grid md:grid-cols-4 md:gap-8 items-baseline">
              <div class="md:col-span-1 mb-4 md:mb-0 relative">
                <div
                  class="absolute left-[-31px] md:left-auto md:right-[-25px] top-1.5 w-3 h-3 rounded-full z-10 ring-4 ring-background"
                  :class="r.latest
                    ? 'bg-tertiary shadow-[0_0_10px_rgba(60,215,255,0.5)]'
                    : 'bg-surface-container-highest border border-outline-variant'"
                ></div>
                <div class="text-xl font-bold text-on-surface">{{ r.version }}</div>
                <div class="text-sm text-on-surface-variant mt-1">{{ r.date }}</div>
                <span
                  v-if="r.latest && !r.placeholder"
                  class="inline-block mt-2 text-xs font-medium bg-tertiary/20 text-tertiary px-2 py-0.5 rounded-full"
                >{{ $t('download.latestBadge') }}</span>
              </div>
              <div class="md:col-span-3 space-y-4">
                <h4 class="text-lg font-semibold" :class="r.latest ? 'text-primary-fixed-dim' : 'text-on-surface'">
                  {{ r.title }}
                </h4>

                <div
                  v-if="r.bodyHtml"
                  class="release-body text-on-surface-variant font-body space-y-2 text-sm leading-relaxed"
                  v-html="r.bodyHtml"
                ></div>
                <p v-else-if="r.placeholder" class="text-sm text-on-surface-variant italic">
                  {{ $t('download.changelogPending') }}
                </p>

                <div v-if="!r.placeholder" class="flex flex-wrap gap-3 pt-2">
                  <a
                    v-if="r.assets.macDmg || r.assets.macZip"
                    :href="r.assets.macDmg || r.assets.macZip"
                    class="inline-flex items-center gap-1.5 text-xs text-on-surface bg-surface-container-high hover:bg-surface-container-highest px-3 py-1.5 rounded-full transition-colors"
                  >
                    <span class="material-symbols-outlined text-[14px]">laptop_mac</span>
                    macOS
                  </a>
                  <a
                    v-if="r.assets.winInstaller || r.assets.winPortable"
                    :href="r.assets.winInstaller || r.assets.winPortable"
                    class="inline-flex items-center gap-1.5 text-xs text-on-surface bg-surface-container-high hover:bg-surface-container-highest px-3 py-1.5 rounded-full transition-colors"
                  >
                    <span class="material-symbols-outlined text-[14px]">desktop_windows</span>
                    Windows
                  </a>
                  <a
                    v-if="r.assets.linuxDeb"
                    :href="r.assets.linuxDeb"
                    class="inline-flex items-center gap-1.5 text-xs text-on-surface bg-surface-container-high hover:bg-surface-container-highest px-3 py-1.5 rounded-full transition-colors"
                  >
                    <span class="material-symbols-outlined text-[14px]">terminal</span>
                    .deb
                  </a>
                  <a
                    v-if="r.assets.linuxAppImage"
                    :href="r.assets.linuxAppImage"
                    class="inline-flex items-center gap-1.5 text-xs text-on-surface bg-surface-container-high hover:bg-surface-container-highest px-3 py-1.5 rounded-full transition-colors"
                  >
                    <span class="material-symbols-outlined text-[14px]">terminal</span>
                    AppImage
                  </a>
                  <a
                    :href="r.htmlUrl"
                    target="_blank"
                    rel="noopener"
                    class="inline-flex items-center gap-1.5 text-xs text-primary hover:text-primary-fixed-dim px-3 py-1.5 transition-colors"
                  >
                    {{ $t('download.viewOnGithub') }}
                    <span class="material-symbols-outlined text-[14px]">open_in_new</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.release-body :deep(h1),
.release-body :deep(h2),
.release-body :deep(h3) {
  @apply text-on-surface font-semibold mt-4 mb-2;
}
.release-body :deep(h1) { @apply text-lg; }
.release-body :deep(h2) { @apply text-base; }
.release-body :deep(h3) { @apply text-sm uppercase tracking-wide; }
.release-body :deep(p) { @apply my-2; }
.release-body :deep(ul),
.release-body :deep(ol) { @apply my-2 pl-5 space-y-1; }
.release-body :deep(ul) { @apply list-disc; }
.release-body :deep(ol) { @apply list-decimal; }
.release-body :deep(a) { @apply text-primary hover:text-primary-fixed-dim underline; }
.release-body :deep(code) {
  @apply bg-surface-container px-1.5 py-0.5 rounded text-xs font-mono text-on-surface;
}
.release-body :deep(pre) {
  @apply bg-surface-container-lowest border border-outline-variant/20 rounded-lg p-3 overflow-x-auto my-3;
}
.release-body :deep(pre code) { @apply bg-transparent p-0; }
.release-body :deep(strong) { @apply text-on-surface font-semibold; }
.release-body :deep(hr) { @apply my-4 border-outline-variant/20; }
.release-body :deep(blockquote) {
  @apply border-l-2 border-outline-variant pl-3 italic my-2;
}
</style>
