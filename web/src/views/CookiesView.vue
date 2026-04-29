<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const lastUpdated = '2026-04-23'
const consentStatus = ref('unknown')

function readConsent() {
  try {
    const raw = localStorage.getItem('echo-cookie-consent')
    if (!raw) return 'unknown'
    const parsed = JSON.parse(raw)
    return parsed.status || 'unknown'
  } catch {
    return 'unknown'
  }
}

function resetConsent() {
  try { localStorage.removeItem('echo-cookie-consent') } catch {}
  consentStatus.value = 'unknown'
  window.dispatchEvent(new Event('echo-cookie-consent-reset'))
}

onMounted(() => { consentStatus.value = readConsent() })
</script>

<template>
  <main class="pt-4 pb-24 px-6 md:px-12 lg:px-24 max-w-4xl mx-auto">
    <header class="mb-12">
      <p class="text-sm text-on-surface-variant mb-2">{{ $t('legal.lastUpdated', { date: lastUpdated }) }}</p>
      <h1 class="text-4xl lg:text-5xl font-bold tracking-tight font-headline">{{ $t('cookies.title') }}</h1>
      <p class="text-lg text-on-surface-variant mt-4 max-w-2xl">{{ $t('cookies.lead') }}</p>
    </header>

    <article class="legal-prose space-y-10">
      <section>
        <h2>{{ $t('cookies.section1.title') }}</h2>
        <p>{{ $t('cookies.section1.p1') }}</p>
      </section>

      <section>
        <h2>{{ $t('cookies.section2.title') }}</h2>
        <p>{{ $t('cookies.section2.intro') }}</p>
        <div class="overflow-x-auto">
          <table class="w-full text-sm mt-4 border border-outline-variant/15 rounded-lg overflow-hidden">
            <thead class="bg-surface-container text-on-surface">
              <tr>
                <th class="text-left px-4 py-3 font-semibold">{{ $t('cookies.table.name') }}</th>
                <th class="text-left px-4 py-3 font-semibold">{{ $t('cookies.table.purpose') }}</th>
                <th class="text-left px-4 py-3 font-semibold">{{ $t('cookies.table.duration') }}</th>
                <th class="text-left px-4 py-3 font-semibold">{{ $t('cookies.table.category') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline-variant/10 text-on-surface-variant">
              <tr>
                <td class="px-4 py-3 font-mono text-xs">echo-cookie-consent</td>
                <td class="px-4 py-3">{{ $t('cookies.table.consentPurpose') }}</td>
                <td class="px-4 py-3">12 {{ $t('cookies.table.months') }}</td>
                <td class="px-4 py-3">{{ $t('cookies.categories.essential') }}</td>
              </tr>
              <tr>
                <td class="px-4 py-3 font-mono text-xs">echo-lang</td>
                <td class="px-4 py-3">{{ $t('cookies.table.langPurpose') }}</td>
                <td class="px-4 py-3">12 {{ $t('cookies.table.months') }}</td>
                <td class="px-4 py-3">{{ $t('cookies.categories.essential') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>{{ $t('cookies.section3.title') }}</h2>
        <p>{{ $t('cookies.section3.p1') }}</p>
        <ul>
          <li>{{ $t('cookies.section3.l1') }}</li>
          <li>{{ $t('cookies.section3.l2') }}</li>
          <li>{{ $t('cookies.section3.l3') }}</li>
          <li>{{ $t('cookies.section3.l4') }}</li>
          <li>{{ $t('cookies.section3.l5') }}</li>
        </ul>
        <p class="mt-4">{{ $t('cookies.section3.p2') }}</p>

        <div class="mt-6 bg-surface-container-low border border-outline-variant/15 rounded-xl p-5">
          <p class="font-semibold text-on-surface mb-3">
            <span class="material-symbols-outlined text-[18px] align-[-4px] mr-1 text-error">do_not_disturb_on</span>
            {{ $t('cookies.section3.notUsedTitle') }}
          </p>
          <ul class="text-sm text-on-surface-variant space-y-1.5 pl-5 list-disc">
            <li>{{ $t('cookies.section3.notUsed1') }}</li>
            <li>{{ $t('cookies.section3.notUsed2') }}</li>
          </ul>
          <p class="text-sm text-on-surface-variant mt-3">{{ $t('cookies.section3.p3') }}</p>
        </div>
      </section>

      <section>
        <h2>{{ $t('cookies.section4.title') }}</h2>
        <p>{{ $t('cookies.section4.p1') }}</p>
        <ul>
          <li><a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener" class="text-primary hover:underline">Chrome</a></li>
          <li><a href="https://support.mozilla.org/kb/cookies-information-websites-store-on-your-computer" target="_blank" rel="noopener" class="text-primary hover:underline">Firefox</a></li>
          <li><a href="https://support.apple.com/guide/safari/manage-cookies-sfri11471/" target="_blank" rel="noopener" class="text-primary hover:underline">Safari</a></li>
          <li><a href="https://support.microsoft.com/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener" class="text-primary hover:underline">Edge</a></li>
        </ul>
      </section>

      <section>
        <h2>{{ $t('cookies.section5.title') }}</h2>
        <p>{{ $t('cookies.section5.p1') }}</p>
        <div class="mt-4 flex items-center gap-4 flex-wrap">
          <span class="text-sm text-on-surface-variant">
            {{ $t('cookies.section5.currentStatus') }}:
            <strong class="text-on-surface">{{ $t(`cookies.status.${consentStatus}`) }}</strong>
          </span>
          <button
            @click="resetConsent"
            class="bg-surface-container hover:bg-surface-container-high text-on-surface px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            {{ $t('cookies.section5.reset') }}
          </button>
        </div>
      </section>
    </article>
  </main>
</template>
