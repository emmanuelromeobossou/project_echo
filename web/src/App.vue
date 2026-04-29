<script setup>
import TopNav from '@/components/TopNav.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import CookieBanner from '@/components/CookieBanner.vue'
import { Analytics } from '@vercel/analytics/vue'
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <TopNav />
    <div class="flex-grow pt-24 min-w-0 w-full">
      <RouterView />
    </div>
    <SiteFooter />
    <CookieBanner />
    <!-- Vercel Web Analytics: cookieless, aggregate page-view counts only.
         Disclosed in /privacy §3 and /cookies §3. No PII, no fingerprint. -->
    <Analytics />
  </div>
</template>

<style>
.legal-prose h2 {
  @apply text-xl md:text-2xl font-semibold text-on-surface mb-3;
}
.legal-prose p {
  @apply text-on-surface-variant leading-relaxed;
}
.legal-prose p + p {
  @apply mt-3;
}
.legal-prose ul {
  @apply mt-3 space-y-2 pl-5 list-disc text-on-surface-variant;
}
.legal-prose ul li::marker {
  @apply text-outline;
}
.legal-prose a {
  @apply text-primary hover:underline;
}
.legal-prose strong {
  @apply text-on-surface font-semibold;
}
</style>
