<template>
  <section class="relative max-w-screen-2xl mx-auto px-8 pt-20 pb-32 flex flex-col lg:flex-row items-center gap-16 overflow-hidden">
    <div class="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-container rounded-full blur-[120px] opacity-30 pointer-events-none"></div>

    <div class="w-full lg:w-1/2 flex flex-col items-start z-10">
      <div class="inline-flex items-center gap-2 px-3 py-1 bg-surface-container-low rounded-full border border-outline-variant/20 mb-8">
        <span class="material-symbols-outlined text-tertiary text-sm">bolt</span>
        <span class="text-sm font-medium text-on-surface-variant tracking-wide">{{ $t('home.badge') }}</span>
      </div>

      <h1 class="font-headline font-bold text-5xl lg:text-7xl leading-[1.1] tracking-[-0.02em] text-white mb-6">
        {{ $t('home.headline1') }}<br />
        <span class="text-gradient-primary">{{ $t('home.headline2') }}</span>
      </h1>

      <p class="font-body text-xl text-on-surface-variant leading-relaxed mb-10 max-w-lg">
        {{ $t('home.lead') }}
      </p>

      <div class="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
        <RouterLink
          to="/download"
          class="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-primary to-primary-fixed-dim text-on-primary rounded-md font-semibold text-lg text-center hover:shadow-[0_0_20px_rgba(185,195,255,0.5)] transition-all duration-300"
        >
          {{ $t('home.ctaDownload') }}
        </RouterLink>
        <a
          href="#features"
          class="w-full sm:w-auto px-8 py-4 bg-transparent border border-outline-variant/30 text-primary rounded-md font-semibold text-lg text-center hover:bg-surface-container-low transition-colors duration-300"
        >
          {{ $t('home.ctaDocs') }}
        </a>
      </div>

      <div class="mt-8 flex flex-wrap items-center gap-4 text-sm text-on-surface-variant">
        <span class="flex items-center gap-1"><span class="material-symbols-outlined text-lg">check_circle</span> {{ $t('home.platforms.macos') }}</span>
        <span class="flex items-center gap-1"><span class="material-symbols-outlined text-lg">check_circle</span> {{ $t('home.platforms.windows') }}</span>
        <span class="flex items-center gap-1"><span class="material-symbols-outlined text-lg">check_circle</span> {{ $t('home.platforms.linux') }}</span>
        <span class="flex items-center gap-1"><span class="material-symbols-outlined text-lg">check_circle</span> {{ $t('home.platforms.mobile') }}</span>
      </div>
    </div>

    <div class="w-full lg:w-1/2 relative z-10">
      <div class="bg-surface-container-lowest rounded-xl p-6 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)] border border-outline-variant/10 transform rotate-1 hover:rotate-0 transition-transform duration-500">
        <div class="flex items-center gap-2 mb-4 border-b border-surface-container-high pb-4">
          <div class="w-3 h-3 rounded-full bg-error"></div>
          <div class="w-3 h-3 rounded-full bg-secondary"></div>
          <div class="w-3 h-3 rounded-full bg-tertiary"></div>
          <div class="ml-4 text-xs font-mono text-on-surface-variant opacity-50">echo-terminal</div>
        </div>
        <pre class="font-mono text-sm text-on-surface-variant leading-relaxed overflow-x-auto"><span class="text-tertiary">~</span> $ echo status
<span class="text-primary">●</span> Daemon running (v1.0.0)
<span class="text-tertiary">~</span> $ echo devices
  <span class="text-primary">✔</span> MacBook Pro (Active)
  <span class="text-primary">✔</span> iPhone 14 Pro (Connected)
  <span class="text-surface-variant">○</span> Windows Desktop (Offline)
<span class="text-tertiary">~</span> $ tail -f ~/.echo/log
[14:02:31] Copied: "function init() {..."
[14:02:32] Synced to iPhone 14 Pro
[14:05:10] Pasted from MacBook Pro
<span class="animate-pulse">_</span></pre>
      </div>

      <div class="absolute -bottom-10 -left-10 bg-surface-container-high/80 backdrop-blur-xl p-4 rounded-xl border border-outline-variant/20 shadow-[0_40px_80px_rgba(0,0,0,0.5)] flex items-center gap-4">
        <div class="bg-primary-container p-3 rounded-lg">
          <span class="material-symbols-outlined text-primary">content_copy</span>
        </div>
        <div>
          <p class="text-sm font-semibold text-white">{{ $t('home.terminal.snippetCopied') }}</p>
          <p class="text-xs text-on-surface-variant">{{ $t('home.terminal.syncedTo') }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
