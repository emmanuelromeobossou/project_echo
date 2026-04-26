<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const lastUpdated = '2026-04-23'
</script>

<template>
  <main class="pt-4 pb-24 px-6 md:px-12 lg:px-24 max-w-4xl mx-auto">
    <header class="mb-12">
      <p class="text-sm text-on-surface-variant mb-2">{{ $t('legal.lastUpdated', { date: lastUpdated }) }}</p>
      <h1 class="text-4xl lg:text-5xl font-bold tracking-tight font-headline">{{ $t('legalNotice.title') }}</h1>
      <p class="text-lg text-on-surface-variant mt-4 max-w-2xl">{{ $t('legalNotice.lead') }}</p>
    </header>

    <article class="legal-prose space-y-10">
      <section>
        <h2>{{ $t('legalNotice.publisher.title') }}</h2>
        <dl class="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-y-2 gap-x-6 text-sm">
          <dt class="text-on-surface-variant">{{ $t('legalNotice.publisher.name') }}</dt>
          <dd class="text-on-surface">Emmanuel Roméo Bossou</dd>

          <dt class="text-on-surface-variant">{{ $t('legalNotice.publisher.status') }}</dt>
          <dd class="text-on-surface">{{ $t('legalNotice.publisher.statusValue') }}</dd>

          <dt class="text-on-surface-variant">{{ $t('legalNotice.publisher.email') }}</dt>
          <dd class="text-on-surface"><a href="mailto:contact@echo.app" class="text-primary hover:underline">contact@echo.app</a></dd>

          <dt class="text-on-surface-variant">{{ $t('legalNotice.publisher.director') }}</dt>
          <dd class="text-on-surface">Emmanuel Roméo Bossou</dd>
        </dl>
      </section>

      <section>
        <h2>{{ $t('legalNotice.host.title') }}</h2>
        <p>{{ $t('legalNotice.host.p1') }}</p>
        <dl class="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-y-2 gap-x-6 text-sm mt-4">
          <dt class="text-on-surface-variant">{{ $t('legalNotice.host.name') }}</dt>
          <dd class="text-on-surface">GitHub, Inc.</dd>

          <dt class="text-on-surface-variant">{{ $t('legalNotice.host.address') }}</dt>
          <dd class="text-on-surface">88 Colin P Kelly Jr St, San Francisco, CA 94107, USA</dd>

          <dt class="text-on-surface-variant">{{ $t('legalNotice.host.website') }}</dt>
          <dd class="text-on-surface"><a href="https://github.com" target="_blank" rel="noopener" class="text-primary hover:underline">github.com</a></dd>
        </dl>
      </section>

      <section>
        <h2>{{ $t('legalNotice.ip.title') }}</h2>
        <p>{{ $t('legalNotice.ip.p1') }}</p>
        <p>{{ $t('legalNotice.ip.p2') }}</p>
      </section>

      <section>
        <h2>{{ $t('legalNotice.liability.title') }}</h2>
        <p>{{ $t('legalNotice.liability.p1') }}</p>
      </section>

      <section>
        <h2>{{ $t('legalNotice.law.title') }}</h2>
        <p>{{ $t('legalNotice.law.p1') }}</p>
      </section>

      <section>
        <h2>{{ $t('legalNotice.contact.title') }}</h2>
        <p>
          {{ $t('legalNotice.contact.p1') }}
          <a href="mailto:contact@echo.app" class="text-primary hover:underline">contact@echo.app</a>
        </p>
      </section>
    </article>
  </main>
</template>
