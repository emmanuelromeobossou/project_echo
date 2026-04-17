<script setup>
const platforms = [
  { name: 'macOS', icon: 'laptop_mac', ext: 'DMG · Intel & Apple Silicon' },
  { name: 'Windows', icon: 'desktop_windows', ext: 'NSIS · x64' },
  { name: 'Linux', icon: 'terminal', ext: 'AppImage · deb · rpm' },
  { name: 'iOS', icon: 'phone_iphone', ext: 'App Store' },
  { name: 'Android', icon: 'android', ext: 'Google Play' }
]
</script>

<template>
  <section class="max-w-screen-xl mx-auto px-8 py-20">
    <div class="text-center mb-16">
      <h1 class="font-headline font-bold text-5xl text-white mb-4">Télécharger Echo</h1>
      <p class="text-lg text-on-surface-variant">Disponible sur toutes vos plateformes.</p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      <article
        v-for="p in platforms"
        :key="p.name"
        class="bg-surface-container-low rounded-xl p-6 border border-outline-variant/10 hover:bg-surface-container-high transition-colors duration-300"
      >
        <span class="material-symbols-outlined text-3xl text-primary mb-4 block">{{ p.icon }}</span>
        <h3 class="font-headline font-semibold text-xl text-white">{{ p.name }}</h3>
        <p class="text-sm text-on-surface-variant mt-1">{{ p.ext }}</p>
        <button class="mt-6 w-full py-3 rounded-md font-semibold bg-gradient-to-r from-primary to-primary-fixed-dim text-on-primary hover:shadow-[0_0_20px_rgba(185,195,255,0.5)] transition-all">
          Télécharger
        </button>
      </article>
    </div>
  </section>
</template>
