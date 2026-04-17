<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { SUPPORTED_LOCALES, setLocale } from '@/i18n'

const { locale, t } = useI18n()
const open = ref(false)
const rootEl = ref(null)

function choose(code) {
  setLocale(code)
  open.value = false
}

function onDocClick(e) {
  if (rootEl.value && !rootEl.value.contains(e.target)) open.value = false
}

onMounted(() => document.addEventListener('click', onDocClick))
onUnmounted(() => document.removeEventListener('click', onDocClick))
</script>

<template>
  <div ref="rootEl" class="relative">
    <button
      class="flex items-center gap-1.5 text-zinc-400 font-medium hover:text-indigo-300 transition-colors text-sm"
      :aria-label="t('lang.label')"
      @click.stop="open = !open"
    >
      <span class="material-symbols-outlined text-lg">language</span>
      <span class="uppercase tracking-wider">{{ locale }}</span>
      <span class="material-symbols-outlined text-sm">expand_more</span>
    </button>
    <div
      v-if="open"
      class="absolute right-0 mt-2 w-40 bg-surface-container-low border border-outline-variant/20 rounded-lg shadow-xl py-1 z-50"
    >
      <button
        v-for="code in SUPPORTED_LOCALES"
        :key="code"
        class="w-full text-left px-3 py-2 text-sm text-on-surface-variant hover:bg-surface-container-high flex items-center justify-between"
        :class="{ 'text-primary': locale === code }"
        @click="choose(code)"
      >
        <span>{{ t(`lang.${code}`) }}</span>
        <span v-if="locale === code" class="material-symbols-outlined text-sm">check</span>
      </button>
    </div>
  </div>
</template>
