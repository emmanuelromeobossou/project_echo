<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const lastUpdated = '2026-04-23'
</script>

<template>
  <main class="pt-4 pb-24 px-6 md:px-12 lg:px-24 max-w-4xl mx-auto">
    <header class="mb-12">
      <p class="text-sm text-on-surface-variant mb-2">{{ $t('legal.lastUpdated', { date: lastUpdated }) }}</p>
      <h1 class="text-4xl lg:text-5xl font-bold tracking-tight font-headline">{{ $t('terms.title') }}</h1>
      <p class="text-lg text-on-surface-variant mt-4 max-w-2xl">{{ $t('terms.lead') }}</p>
    </header>

    <article class="legal-prose space-y-10">
      <section>
        <h2>{{ $t('terms.section1.title') }}</h2>
        <p>{{ $t('terms.section1.p1') }}</p>
      </section>

      <section>
        <h2>{{ $t('terms.section2.title') }}</h2>
        <p>{{ $t('terms.section2.p1') }}</p>
        <ul>
          <li>{{ $t('terms.section2.l1') }}</li>
          <li>{{ $t('terms.section2.l2') }}</li>
          <li>{{ $t('terms.section2.l3') }}</li>
        </ul>
      </section>

      <section>
        <h2>{{ $t('terms.section3.title') }}</h2>
        <p>{{ $t('terms.section3.p1') }}</p>
        <p>{{ $t('terms.section3.p2') }}</p>
      </section>

      <section>
        <h2>{{ $t('terms.section4.title') }}</h2>
        <p>{{ $t('terms.section4.p1') }}</p>
        <ul>
          <li>{{ $t('terms.section4.l1') }}</li>
          <li>{{ $t('terms.section4.l2') }}</li>
          <li>{{ $t('terms.section4.l3') }}</li>
          <li>{{ $t('terms.section4.l4') }}</li>
        </ul>
      </section>

      <section>
        <h2>{{ $t('terms.section5.title') }}</h2>
        <p>{{ $t('terms.section5.p1') }}</p>
      </section>

      <section>
        <h2>{{ $t('terms.section6.title') }}</h2>
        <p>{{ $t('terms.section6.p1') }}</p>
      </section>

      <section>
        <h2>{{ $t('terms.section7.title') }}</h2>
        <p>{{ $t('terms.section7.p1') }}</p>
      </section>

      <section>
        <h2>{{ $t('terms.section8.title') }}</h2>
        <p>{{ $t('terms.section8.p1') }}</p>
      </section>

      <section>
        <h2>{{ $t('terms.section9.title') }}</h2>
        <p>{{ $t('terms.section9.p1') }}</p>
      </section>

      <section>
        <h2>{{ $t('terms.section10.title') }}</h2>
        <p>{{ $t('terms.section10.p1') }}</p>
        <p class="mt-2">
          {{ $t('terms.section10.contact') }}
          <a href="mailto:legal@echo.app" class="text-primary hover:underline">legal@echo.app</a>
        </p>
      </section>
    </article>
  </main>
</template>
