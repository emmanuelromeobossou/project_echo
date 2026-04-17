<script setup>
import TopNav from '@/components/TopNav.vue'
import SiteFooter from '@/components/SiteFooter.vue'
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <TopNav />
    <main class="flex-grow pt-24">
      <RouterView />
    </main>
    <SiteFooter />
  </div>
</template>
