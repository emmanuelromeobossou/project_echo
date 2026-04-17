<template>
  <footer class="w-full border-t border-zinc-800/50 bg-zinc-950 mt-auto relative z-10">
    <div class="absolute inset-0 bg-surface-container-lowest/50 pointer-events-none mix-blend-overlay"></div>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 px-8 py-16 max-w-7xl mx-auto relative z-10">
      <div class="flex flex-col gap-4">
        <span class="text-xl font-black tracking-tighter text-zinc-100">Echo</span>
        <p class="text-sm tracking-wide text-zinc-500">
          © {{ new Date().getFullYear() }} Echo. Le conduit transparent de votre workflow numérique.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <RouterLink class="text-sm text-zinc-500 hover:text-white transition-colors" to="/">Features</RouterLink>
        <RouterLink class="text-sm text-zinc-500 hover:text-white transition-colors" to="/pricing">Pricing</RouterLink>
        <RouterLink class="text-sm text-zinc-500 hover:text-white transition-colors" to="/download">Download</RouterLink>
      </div>

      <div class="flex flex-col gap-3">
        <a class="text-sm text-zinc-500 hover:text-white transition-colors" href="#">Security</a>
        <a class="text-sm text-zinc-500 hover:text-white transition-colors" href="#">Privacy</a>
        <a class="text-sm text-zinc-500 hover:text-white transition-colors" href="#">Terms</a>
      </div>

      <div class="flex flex-col gap-4 items-start lg:items-end">
        <div class="flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-full border border-outline-variant/10">
          <div class="w-2 h-2 rounded-full bg-tertiary"></div>
          <span class="text-xs text-zinc-400 font-medium">All systems operational</span>
        </div>
      </div>
    </div>
  </footer>
</template>
