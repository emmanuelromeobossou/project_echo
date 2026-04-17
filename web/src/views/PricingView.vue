<script setup>
const plans = [
  {
    name: 'Free',
    price: '0€',
    period: '/mois',
    desc: 'Pour commencer',
    features: ['Texte + liens', '2 appareils', 'TTL 24h', '5 éléments dans l\'historique'],
    cta: 'Commencer',
    highlight: false
  },
  {
    name: 'Pro',
    price: '3,99€',
    period: '/mois',
    desc: 'Pour les power users',
    features: ['Tous les médias', '10 appareils', 'TTL 7 jours', '200 éléments dans l\'historique'],
    cta: 'Passer Pro',
    highlight: true
  },
  {
    name: 'Team',
    price: '9,99€',
    period: '/mois',
    desc: 'Pour les équipes',
    features: ['25 appareils', 'Partage d\'équipe', 'TTL 30 jours', 'Historique illimité'],
    cta: 'Essayer Team',
    highlight: false
  }
]
</script>

<template>
  <section class="max-w-screen-xl mx-auto px-8 py-20">
    <div class="text-center mb-16">
      <h1 class="font-headline font-bold text-5xl text-white mb-4">Un prix pour chaque usage</h1>
      <p class="text-lg text-on-surface-variant">Commencez gratuitement. Évoluez quand vous en avez besoin.</p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div
        v-for="plan in plans"
        :key="plan.name"
        class="rounded-xl p-8 border transition-all duration-300"
        :class="plan.highlight
          ? 'bg-surface-container border-primary/40 shadow-[0_0_40px_rgba(185,195,255,0.15)] scale-105'
          : 'bg-surface-container-low border-outline-variant/10 hover:bg-surface-container'"
      >
        <h3 class="font-headline font-semibold text-2xl text-white">{{ plan.name }}</h3>
        <p class="text-sm text-on-surface-variant mt-1">{{ plan.desc }}</p>
        <div class="mt-6 flex items-baseline gap-1">
          <span class="text-5xl font-bold text-white">{{ plan.price }}</span>
          <span class="text-on-surface-variant">{{ plan.period }}</span>
        </div>
        <ul class="mt-8 space-y-3">
          <li v-for="f in plan.features" :key="f" class="flex items-center gap-2 text-on-surface-variant">
            <span class="material-symbols-outlined text-tertiary text-lg">check_circle</span>
            <span class="text-sm">{{ f }}</span>
          </li>
        </ul>
        <button
          class="mt-8 w-full py-3 rounded-md font-semibold transition-all"
          :class="plan.highlight
            ? 'bg-gradient-to-r from-primary to-primary-fixed-dim text-on-primary hover:shadow-[0_0_20px_rgba(185,195,255,0.5)]'
            : 'bg-surface-container-high text-white hover:bg-surface-container-highest'"
        >
          {{ plan.cta }}
        </button>
      </div>
    </div>
  </section>
</template>
