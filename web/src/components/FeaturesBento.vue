<template>
  <section id="features" class="max-w-screen-2xl mx-auto px-8 py-24 relative">
    <div class="mb-16 max-w-2xl">
      <h2 class="font-headline font-bold text-3xl lg:text-4xl text-white mb-4">
        Utilitaire invisible.<br />Capacité infinie.
      </h2>
      <p class="font-body text-lg text-on-surface-variant leading-relaxed">
        Conçu pour disparaître dans votre workflow jusqu'à l'instant précis où vous en avez besoin.
      </p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="md:col-span-2 bg-surface-container-low rounded-xl p-8 hover:bg-surface-container-high transition-colors duration-300 flex flex-col justify-between group">
        <div class="mb-12">
          <span class="material-symbols-outlined text-4xl text-tertiary mb-6 block">bolt</span>
          <h3 class="font-headline font-semibold text-2xl text-white mb-2">Synchronisation sans latence</h3>
          <p class="text-on-surface-variant leading-relaxed max-w-md">
            Notre protocole custom rend votre historique de presse-papiers disponible sur tous vos appareils avant même que vous ne changiez d'écran.
          </p>
        </div>
        <div class="h-40 w-full rounded-lg bg-surface-container-lowest border border-outline-variant/10 overflow-hidden relative">
          <div class="absolute inset-0 flex items-center justify-center gap-8">
            <div class="w-16 h-16 bg-surface-container rounded-lg flex items-center justify-center border border-outline-variant/20 group-hover:border-tertiary/50 transition-colors">
              <span class="material-symbols-outlined text-on-surface-variant group-hover:text-tertiary">laptop_mac</span>
            </div>
            <div class="h-px w-24 bg-gradient-to-r from-transparent via-tertiary/50 to-transparent relative">
              <div class="absolute top-1/2 left-0 -translate-y-1/2 w-2 h-2 rounded-full bg-tertiary blur-[2px] animate-[pulse_1s_ease-in-out_infinite]"></div>
            </div>
            <div class="w-16 h-16 bg-surface-container rounded-lg flex items-center justify-center border border-outline-variant/20 group-hover:border-primary/50 transition-colors">
              <span class="material-symbols-outlined text-on-surface-variant group-hover:text-primary">smartphone</span>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-surface-container-low rounded-xl p-8 hover:bg-surface-container-high transition-colors duration-300">
        <span class="material-symbols-outlined text-3xl text-primary mb-6 block">encrypted</span>
        <h3 class="font-headline font-semibold text-xl text-white mb-2">Chiffré de bout en bout</h3>
        <p class="text-on-surface-variant leading-relaxed text-sm">
          Vos snippets sont chiffrés localement avant de quitter votre appareil. Nous ne voyons jamais vos données.
        </p>
      </div>

      <div class="bg-surface-container-low rounded-xl p-8 hover:bg-surface-container-high transition-colors duration-300">
        <span class="material-symbols-outlined text-3xl text-secondary mb-6 block">history</span>
        <h3 class="font-headline font-semibold text-xl text-white mb-2">Historique infini</h3>
        <p class="text-on-surface-variant leading-relaxed text-sm">
          Parcourez des mois d'historique instantanément grâce à notre base locale optimisée.
        </p>
      </div>

      <div class="md:col-span-2 bg-surface-container-low rounded-xl p-8 hover:bg-surface-container-high transition-colors duration-300 relative overflow-hidden">
        <div class="absolute right-0 top-0 w-64 h-full bg-gradient-to-l from-primary-container/20 to-transparent pointer-events-none"></div>
        <div class="relative z-10 w-full md:w-2/3">
          <span class="material-symbols-outlined text-4xl text-primary-fixed-dim mb-6 block">code</span>
          <h3 class="font-headline font-semibold text-2xl text-white mb-2">Developer First</h3>
          <p class="text-on-surface-variant leading-relaxed mb-6">
            Conçu pour les amoureux du terminal. CLI, formatage JSON à la volée, rich text strippé automatiquement.
          </p>
          <div class="bg-surface-container-lowest p-4 rounded-lg font-mono text-sm text-on-surface-variant border border-outline-variant/10">
            &gt; echo get --last --format json<br />
            <span class="text-tertiary">{"status": "success", "data": "..."}</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
