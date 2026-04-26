<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const STORAGE_KEY = 'echo-cookie-consent'
const visible = ref(false)

function readConsent() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function save(status) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ status, at: new Date().toISOString() })
    )
  } catch { /* storage blocked — fine, banner will reappear next visit */ }
}

function accept() {
  save('accepted')
  visible.value = false
}

function refuse() {
  // Echo only sets functional cookies, so "refuse" just dismisses the banner.
  // If analytics/marketing cookies are added later, gate them behind this flag.
  save('refused')
  visible.value = false
}

function onReset() {
  visible.value = true
}

onMounted(() => {
  if (!readConsent()) visible.value = true
  window.addEventListener('echo-cookie-consent-reset', onReset)
})
onBeforeUnmount(() => {
  window.removeEventListener('echo-cookie-consent-reset', onReset)
})
</script>

<template>
  <Transition name="cookie-fade">
    <div
      v-if="visible"
      role="dialog"
      aria-live="polite"
      aria-labelledby="cookie-banner-title"
      class="fixed bottom-4 left-4 right-4 md:left-6 md:right-auto md:max-w-md z-50 bg-surface-container-lowest border border-outline-variant/20 rounded-xl shadow-[0_20px_50px_-10px_rgba(0,0,0,0.6)] p-5 backdrop-blur-md"
    >
      <div class="flex items-start gap-3">
        <span class="material-symbols-outlined text-primary text-[22px] shrink-0 mt-0.5">cookie</span>
        <div class="flex-1">
          <p id="cookie-banner-title" class="font-semibold text-on-surface mb-1">
            {{ $t('cookieBanner.title') }}
          </p>
          <p class="text-sm text-on-surface-variant leading-relaxed">
            {{ $t('cookieBanner.body') }}
            <RouterLink to="/cookies" class="text-primary hover:underline">
              {{ $t('cookieBanner.learnMore') }}
            </RouterLink>
          </p>
        </div>
      </div>
      <div class="flex gap-2 mt-4 justify-end">
        <button
          @click="refuse"
          class="text-sm text-on-surface-variant hover:text-on-surface px-4 py-2 rounded-lg transition-colors"
        >
          {{ $t('cookieBanner.refuse') }}
        </button>
        <button
          @click="accept"
          class="text-sm font-medium bg-primary text-on-primary hover:bg-primary/90 px-4 py-2 rounded-lg transition-colors"
        >
          {{ $t('cookieBanner.accept') }}
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.cookie-fade-enter-active,
.cookie-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.cookie-fade-enter-from,
.cookie-fade-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
</style>
