<script setup>
const year = new Date().getFullYear()
</script>

<template>
  <footer class="w-full border-t border-zinc-800/50 bg-zinc-950 mt-auto relative z-10">
    <div class="absolute inset-0 bg-surface-container-lowest/50 pointer-events-none mix-blend-overlay"></div>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 px-8 py-16 max-w-7xl mx-auto relative z-10">
      <div class="flex flex-col gap-4">
        <div class="flex items-center gap-2">
          <picture>
            <source srcset="/logos/echo-mark-128.webp" type="image/webp" />
            <img src="/logos/echo-mark-128.png" width="28" height="28" alt="" class="h-7 w-7" />
          </picture>
          <span class="text-xl font-black tracking-tighter text-zinc-100 lowercase">echo</span>
        </div>
        <p class="text-sm tracking-wide text-zinc-500">
          {{ $t('footer.copyright', { year }) }} {{ $t('footer.tagline') }}
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <RouterLink class="text-sm text-zinc-500 hover:text-white transition-colors" to="/">{{ $t('nav.features') }}</RouterLink>
        <RouterLink class="text-sm text-zinc-500 hover:text-white transition-colors" to="/pricing">{{ $t('nav.pricing') }}</RouterLink>
        <RouterLink class="text-sm text-zinc-500 hover:text-white transition-colors" to="/download">{{ $t('nav.download') }}</RouterLink>
      </div>

      <div class="flex flex-col gap-3">
        <RouterLink class="text-sm text-zinc-500 hover:text-white transition-colors" to="/privacy">{{ $t('footer.privacy') }}</RouterLink>
        <RouterLink class="text-sm text-zinc-500 hover:text-white transition-colors" to="/cookies">{{ $t('footer.cookies') }}</RouterLink>
        <RouterLink class="text-sm text-zinc-500 hover:text-white transition-colors" to="/terms">{{ $t('footer.terms') }}</RouterLink>
        <RouterLink class="text-sm text-zinc-500 hover:text-white transition-colors" to="/legal">{{ $t('footer.legalNotice') }}</RouterLink>
        <RouterLink class="text-sm text-zinc-500 hover:text-white transition-colors" to="/account/delete">{{ $t('footer.deleteAccount') }}</RouterLink>
      </div>

      <div class="flex flex-col gap-4 items-start lg:items-end">
        <div class="flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-full border border-outline-variant/10">
          <div class="w-2 h-2 rounded-full bg-tertiary"></div>
          <span class="text-xs text-zinc-400 font-medium">{{ $t('footer.status') }}</span>
        </div>
      </div>
    </div>
  </footer>
</template>
