<script setup>
import { ref } from 'vue'
import LanguageSwitcher from './LanguageSwitcher.vue'

const mobileOpen = ref(false)
</script>

<template>
  <nav class="fixed top-0 w-full z-50 bg-zinc-950/70 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.3)]">
    <div class="flex justify-between items-center w-full px-8 py-4 max-w-screen-2xl mx-auto tracking-tight">
      <RouterLink to="/" class="flex items-center gap-2" aria-label="Echo">
        <picture>
          <source srcset="/logos/echo-mark-64.png 1x, /logos/echo-mark-128.webp 2x" type="image/webp" />
          <img src="/logos/echo-mark-64.png" width="32" height="32" alt="" class="h-8 w-8" />
        </picture>
        <span class="text-2xl font-bold tracking-tighter text-white lowercase">echo</span>
      </RouterLink>

      <div class="hidden md:flex items-center gap-8">
        <RouterLink
          to="/"
          class="font-medium transition-all duration-300"
          active-class="text-white font-semibold border-b-2 border-indigo-400 pb-1"
          exact-active-class="text-white font-semibold border-b-2 border-indigo-400 pb-1"
        >
          {{ $t('nav.features') }}
        </RouterLink>
        <RouterLink to="/pricing" class="text-zinc-400 font-medium hover:text-indigo-300 transition-all duration-300">
          {{ $t('nav.pricing') }}
        </RouterLink>
        <RouterLink to="/download" class="text-zinc-400 font-medium hover:text-indigo-300 transition-all duration-300">
          {{ $t('nav.download') }}
        </RouterLink>
        <a href="#" class="text-zinc-400 font-medium hover:text-indigo-300 transition-all duration-300">{{ $t('nav.docs') }}</a>
      </div>

      <div class="hidden md:flex items-center gap-4">
        <LanguageSwitcher />
        <a href="#" class="text-zinc-400 font-medium hover:text-indigo-300 transition-all duration-300">{{ $t('nav.signIn') }}</a>
        <RouterLink
          to="/download"
          class="bg-gradient-to-r from-primary to-primary-fixed-dim text-on-primary px-5 py-2 rounded-md font-semibold hover:shadow-[0_0_15px_rgba(185,195,255,0.4)] transition-all duration-300"
        >
          {{ $t('nav.getStarted') }}
        </RouterLink>
      </div>

      <button class="md:hidden text-zinc-400 hover:text-white" @click="mobileOpen = !mobileOpen">
        <span class="material-symbols-outlined">{{ mobileOpen ? 'close' : 'menu' }}</span>
      </button>
    </div>

    <div v-if="mobileOpen" class="md:hidden border-t border-zinc-800/50 px-8 py-4 flex flex-col gap-3 bg-zinc-950/90">
      <RouterLink to="/" class="text-zinc-300" @click="mobileOpen = false">{{ $t('nav.features') }}</RouterLink>
      <RouterLink to="/pricing" class="text-zinc-300" @click="mobileOpen = false">{{ $t('nav.pricing') }}</RouterLink>
      <RouterLink to="/download" class="text-zinc-300" @click="mobileOpen = false">{{ $t('nav.download') }}</RouterLink>
      <div class="pt-2 border-t border-zinc-800/50"><LanguageSwitcher /></div>
    </div>
  </nav>
</template>
