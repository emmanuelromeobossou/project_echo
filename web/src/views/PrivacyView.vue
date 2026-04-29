<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const lastUpdated = '2026-04-23'
</script>

<template>
  <main class="pt-4 pb-24 px-6 md:px-12 lg:px-24 max-w-4xl mx-auto">
    <header class="mb-12">
      <p class="text-sm text-on-surface-variant mb-2">{{ $t('legal.lastUpdated', { date: lastUpdated }) }}</p>
      <h1 class="text-4xl lg:text-5xl font-bold tracking-tight font-headline">{{ $t('privacy.title') }}</h1>
      <p class="text-lg text-on-surface-variant mt-4 max-w-2xl">{{ $t('privacy.lead') }}</p>
    </header>

    <article class="legal-prose space-y-10">
      <section>
        <h2>{{ $t('privacy.section1.title') }}</h2>
        <p>{{ $t('privacy.section1.p1') }}</p>
        <p>{{ $t('privacy.section1.p2') }}</p>
      </section>

      <section>
        <h2>{{ $t('privacy.section2.title') }}</h2>
        <p>{{ $t('privacy.section2.intro') }}</p>
        <ul>
          <li><strong>{{ $t('privacy.section2.item1.label') }}</strong> — {{ $t('privacy.section2.item1.body') }}</li>
          <li><strong>{{ $t('privacy.section2.item2.label') }}</strong> — {{ $t('privacy.section2.item2.body') }}</li>
          <li><strong>{{ $t('privacy.section2.item3.label') }}</strong> — {{ $t('privacy.section2.item3.body') }}</li>
          <li><strong>{{ $t('privacy.section2.item4.label') }}</strong> — {{ $t('privacy.section2.item4.body') }}</li>
        </ul>
      </section>

      <section>
        <h2>{{ $t('privacy.section3.title') }}</h2>
        <p>{{ $t('privacy.section3.p1') }}</p>
        <p>{{ $t('privacy.section3.p2') }}</p>

        <div class="mt-5 bg-surface-container-low border border-outline-variant/15 rounded-xl p-5">
          <p class="font-semibold text-on-surface mb-2">
            <span class="material-symbols-outlined text-[18px] align-[-4px] mr-1 text-tertiary">analytics</span>
            {{ $t('privacy.section3.analyticsTitle') }}
          </p>
          <p class="text-sm text-on-surface-variant">{{ $t('privacy.section3.analyticsBody') }}</p>
        </div>
      </section>

      <section>
        <h2>{{ $t('privacy.section4.title') }}</h2>
        <ul>
          <li>{{ $t('privacy.section4.l1') }}</li>
          <li>{{ $t('privacy.section4.l2') }}</li>
          <li>{{ $t('privacy.section4.l3') }}</li>
          <li>{{ $t('privacy.section4.l4') }}</li>
          <li>{{ $t('privacy.section4.l5') }}</li>
          <li>{{ $t('privacy.section4.l6') }}</li>
        </ul>
        <p class="mt-4">{{ $t('privacy.section4.contact') }} <a href="mailto:privacy@echo.app" class="text-primary hover:underline">privacy@echo.app</a></p>

        <div class="mt-6 bg-surface-container-low border border-outline-variant/15 rounded-xl p-5">
          <p class="font-semibold text-on-surface mb-2">
            <span class="material-symbols-outlined text-[18px] align-[-4px] mr-1 text-error">delete_forever</span>
            {{ $t('privacy.section4.deleteTitle') }}
          </p>
          <p class="text-sm text-on-surface-variant mb-3">{{ $t('privacy.section4.deleteBody') }}</p>
          <RouterLink
            to="/account/delete"
            class="inline-flex items-center gap-2 bg-error/10 text-error hover:bg-error/20 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <span class="material-symbols-outlined text-[16px]">arrow_forward</span>
            {{ $t('privacy.section4.deleteCta') }}
          </RouterLink>
        </div>
      </section>

      <section>
        <h2>{{ $t('privacy.section5.title') }}</h2>
        <p>{{ $t('privacy.section5.p1') }}</p>
        <p>{{ $t('privacy.section5.p2') }}</p>
      </section>

      <section>
        <h2>{{ $t('privacy.section6.title') }}</h2>
        <p>{{ $t('privacy.section6.p1') }}</p>
        <p>{{ $t('privacy.section6.p2') }}</p>
      </section>

      <section>
        <h2>{{ $t('privacy.section7.title') }}</h2>
        <p>{{ $t('privacy.section7.p1') }}</p>
      </section>

      <section>
        <h2>{{ $t('privacy.section8.title') }}</h2>
        <p>{{ $t('privacy.section8.p1') }}</p>
        <p>{{ $t('privacy.section8.p2') }}</p>
      </section>
    </article>
  </main>
</template>
