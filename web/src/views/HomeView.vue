<script setup>
import HeroSection from '@/components/HeroSection.vue'
import FeaturesBento from '@/components/FeaturesBento.vue'
import WaitlistSignup from '@/components/WaitlistSignup.vue'
</script>

<template>
  <HeroSection />
  <FeaturesBento />
  <section class="px-6 md:px-12 lg:px-24 pb-24 max-w-screen-2xl mx-auto w-full">
    <WaitlistSignup variant="hero" />
  </section>
</template>
