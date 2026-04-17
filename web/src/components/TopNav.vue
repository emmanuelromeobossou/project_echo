<script setup>
import { ref } from 'vue'
const mobileOpen = ref(false)
</script>

<template>
  <nav class="fixed top-0 w-full z-50 bg-zinc-950/70 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.3)]">
    <div class="flex justify-between items-center w-full px-8 py-4 max-w-screen-2xl mx-auto tracking-tight">
      <RouterLink to="/" class="flex items-center gap-2">
        <span class="material-symbols-outlined text-indigo-300 text-3xl">sync_alt</span>
        <span class="text-2xl font-bold tracking-tighter text-white">Echo</span>
      </RouterLink>

      <div class="hidden md:flex items-center gap-8">
        <RouterLink
          to="/"
          class="font-medium transition-all duration-300"
          active-class="text-white font-semibold border-b-2 border-indigo-400 pb-1"
          exact-active-class="text-white font-semibold border-b-2 border-indigo-400 pb-1"
        >
          Features
        </RouterLink>
        <RouterLink to="/pricing" class="text-zinc-400 font-medium hover:text-indigo-300 transition-all duration-300">
          Pricing
        </RouterLink>
        <RouterLink to="/download" class="text-zinc-400 font-medium hover:text-indigo-300 transition-all duration-300">
          Download
        </RouterLink>
        <a href="#" class="text-zinc-400 font-medium hover:text-indigo-300 transition-all duration-300">Docs</a>
      </div>

      <div class="hidden md:flex items-center gap-4">
        <a href="#" class="text-zinc-400 font-medium hover:text-indigo-300 transition-all duration-300">Sign In</a>
        <RouterLink
          to="/download"
          class="bg-gradient-to-r from-primary to-primary-fixed-dim text-on-primary px-5 py-2 rounded-md font-semibold hover:shadow-[0_0_15px_rgba(185,195,255,0.4)] transition-all duration-300"
        >
          Get Started
        </RouterLink>
      </div>

      <button class="md:hidden text-zinc-400 hover:text-white" @click="mobileOpen = !mobileOpen">
        <span class="material-symbols-outlined">{{ mobileOpen ? 'close' : 'menu' }}</span>
      </button>
    </div>

    <div v-if="mobileOpen" class="md:hidden border-t border-zinc-800/50 px-8 py-4 flex flex-col gap-3 bg-zinc-950/90">
      <RouterLink to="/" class="text-zinc-300" @click="mobileOpen = false">Features</RouterLink>
      <RouterLink to="/pricing" class="text-zinc-300" @click="mobileOpen = false">Pricing</RouterLink>
      <RouterLink to="/download" class="text-zinc-300" @click="mobileOpen = false">Download</RouterLink>
    </div>
  </nav>
</template>
