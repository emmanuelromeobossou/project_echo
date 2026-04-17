<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { t, tm } = useI18n()
const billing = ref('monthly')

const plans = computed(() => [
  {
    key: 'free',
    price: '0€',
    period: billing.value === 'monthly' ? t('pricing.perMonth') : t('pricing.perYear'),
    highlight: false
  },
  {
    key: 'pro',
    price: billing.value === 'monthly' ? '8€' : '76€',
    period: billing.value === 'monthly' ? t('pricing.perMonth') : t('pricing.perYear'),
    highlight: true
  },
  {
    key: 'team',
    price: billing.value === 'monthly' ? '15€' : '144€',
    period: billing.value === 'monthly' ? t('pricing.perUserMonth') : t('pricing.perUserYear'),
    highlight: false
  }
])

const comparison = computed(() => tm('pricing.compareRows'))
const faqs = computed(() => tm('pricing.faqs'))
</script>

<template>
  <section class="max-w-4xl mx-auto px-6 text-center mb-20">
    <h1 class="font-headline font-bold text-5xl md:text-7xl tracking-tighter text-on-surface mb-6 bg-clip-text text-transparent bg-gradient-to-br from-white to-on-surface-variant">
      {{ $t('pricing.headline1') }}<br />{{ $t('pricing.headline2') }}
    </h1>
    <p class="font-body text-lg md:text-xl text-on-surface-variant mb-10 max-w-2xl mx-auto leading-relaxed">
      {{ $t('pricing.lead') }}
    </p>

    <div class="inline-flex items-center bg-surface-container-lowest p-1 rounded-full border border-outline-variant/20 mb-16">
      <button
        class="px-6 py-2 rounded-full font-medium text-sm transition-colors"
        :class="billing === 'monthly'
          ? 'bg-surface-container-high text-on-surface shadow-sm'
          : 'text-on-surface-variant hover:text-on-surface'"
        @click="billing = 'monthly'"
      >
        {{ $t('pricing.billing.monthly') }}
      </button>
      <button
        class="px-6 py-2 rounded-full font-medium text-sm transition-colors"
        :class="billing === 'yearly'
          ? 'bg-surface-container-high text-on-surface shadow-sm'
          : 'text-on-surface-variant hover:text-on-surface'"
        @click="billing = 'yearly'"
      >
        {{ $t('pricing.billing.yearly') }}
        <span class="text-tertiary ml-1 text-xs">{{ $t('pricing.billing.yearlyBadge') }}</span>
      </button>
    </div>
  </section>

  <section class="max-w-7xl mx-auto px-6 mb-32">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
      <div
        v-for="plan in plans"
        :key="plan.key"
        class="rounded-xl p-8 transition-transform duration-300 hover:scale-[1.02] hover:bg-surface-container-high flex flex-col h-full relative overflow-hidden"
        :class="plan.highlight
          ? 'bg-surface-container-low ring-1 ring-primary/30 shadow-[0_0_40px_rgba(185,195,255,0.05)]'
          : 'bg-surface-container'"
      >
        <div v-if="plan.highlight" class="absolute top-0 right-0 bg-primary/10 text-primary text-xs font-bold px-3 py-1 rounded-bl-lg">
          {{ $t('pricing.popular') }}
        </div>

        <h3 class="font-headline font-semibold text-2xl text-on-surface mb-2">{{ $t(`pricing.plans.${plan.key}.name`) }}</h3>
        <p class="text-on-surface-variant text-sm mb-6 h-10">{{ $t(`pricing.plans.${plan.key}.desc`) }}</p>
        <div class="mb-8">
          <span class="text-4xl font-bold tracking-tighter text-on-surface">{{ plan.price }}</span>
          <span class="text-on-surface-variant text-sm">{{ plan.period }}</span>
        </div>

        <button
          class="w-full py-3 px-4 rounded-md font-medium mb-8 transition-all"
          :class="plan.highlight
            ? 'bg-gradient-to-br from-primary to-primary-fixed-dim text-on-primary hover:shadow-[0_0_15px_rgba(185,195,255,0.3)]'
            : 'border border-outline-variant/30 text-primary hover:bg-surface-container-highest'"
        >
          {{ $t(`pricing.plans.${plan.key}.cta`) }}
        </button>

        <ul class="space-y-4 flex-grow text-sm text-on-surface-variant">
          <li v-for="(f, i) in tm(`pricing.plans.${plan.key}.features`)" :key="i" class="flex items-start gap-3">
            <span
              class="material-symbols-outlined text-xl"
              :class="plan.highlight ? 'text-tertiary' : 'text-primary'"
            >check</span>
            <span :class="plan.highlight ? 'text-on-surface' : ''">{{ f }}</span>
          </li>
        </ul>
      </div>
    </div>
  </section>

  <section class="max-w-5xl mx-auto px-6 mb-32 hidden md:block">
    <h2 class="font-headline text-3xl font-bold text-center mb-12 tracking-tight">{{ $t('pricing.compareTitle') }}</h2>
    <div class="bg-surface-container-lowest rounded-xl p-1 overflow-hidden border border-outline-variant/10">
      <table class="w-full text-left text-sm">
        <thead>
          <tr class="border-b border-outline-variant/20">
            <th class="py-4 px-6 font-semibold text-on-surface-variant w-1/3">{{ $t('pricing.compareHeaders.feature') }}</th>
            <th class="py-4 px-6 font-semibold text-on-surface w-1/6">{{ $t('pricing.compareHeaders.free') }}</th>
            <th class="py-4 px-6 font-semibold text-primary w-1/6">{{ $t('pricing.compareHeaders.pro') }}</th>
            <th class="py-4 px-6 font-semibold text-on-surface w-1/6">{{ $t('pricing.compareHeaders.team') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-outline-variant/10">
          <tr v-for="(row, i) in comparison" :key="i" class="hover:bg-surface-container/50 transition-colors">
            <td class="py-4 px-6 text-on-surface-variant">{{ row.feature }}</td>
            <td class="py-4 px-6 text-on-surface">{{ row.free }}</td>
            <td class="py-4 px-6 text-on-surface">{{ row.pro }}</td>
            <td class="py-4 px-6 text-on-surface">{{ row.team }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="max-w-3xl mx-auto px-6 mb-20">
    <h2 class="font-headline text-3xl font-bold text-center mb-12 tracking-tight">{{ $t('pricing.faqTitle') }}</h2>
    <div class="space-y-4">
      <div
        v-for="(item, i) in faqs"
        :key="i"
        class="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant/10"
      >
        <details class="group">
          <summary class="flex justify-between items-center font-medium cursor-pointer list-none text-on-surface">
            <span>{{ item.q }}</span>
            <span class="transition group-open:rotate-180 text-on-surface-variant">
              <span class="material-symbols-outlined">expand_more</span>
            </span>
          </summary>
          <div class="text-on-surface-variant mt-4 text-sm leading-relaxed">
            {{ item.a }}
          </div>
        </details>
      </div>
    </div>
  </section>
</template>
