<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { supabase } from '@/lib/supabase.js'

const props = defineProps({
  variant: {
    type: String,
    default: 'card', // 'hero' | 'android' | 'card'
    validator: (v) => ['hero', 'android', 'card'].includes(v)
  }
})

const { t, locale } = useI18n()

const email = ref('')
const status = ref('idle') // idle | submitting | success | already | error
const errorMessage = ref('')

const ctaLabel = computed(() => {
  if (status.value === 'submitting') return t('waitlist.sending')
  if (props.variant === 'android') return t('waitlist.submitAndroid')
  return t('waitlist.submit')
})

async function submit() {
  const value = email.value.trim().toLowerCase()
  if (!value || !value.includes('@')) {
    status.value = 'error'
    errorMessage.value = t('waitlist.error.invalid')
    return
  }
  status.value = 'submitting'
  errorMessage.value = ''

  const { error } = await supabase.from('waitlist').insert({
    email: value,
    language: locale.value === 'fr' ? 'fr' : 'en',
    source: props.variant
  })

  if (!error) {
    status.value = 'success'
    return
  }
  // 23505 = unique_violation in Postgres → email already on the list. We
  // surface a friendly "you're already in" message rather than an error so
  // the user gets the same closure as a fresh signup.
  if (error.code === '23505' || /duplicate|unique/i.test(error.message)) {
    status.value = 'already'
    return
  }
  if (error.code === 'CONFIG_MISSING') {
    status.value = 'error'
    errorMessage.value = t('waitlist.error.config')
    return
  }
  status.value = 'error'
  errorMessage.value = error.message || t('waitlist.error.network')
}

function reset() {
  status.value = 'idle'
  email.value = ''
  errorMessage.value = ''
}
</script>

<template>
  <div
    class="bg-surface-container-lowest border border-outline-variant/15 rounded-2xl p-6 md:p-8"
    :class="{
      'max-w-2xl mx-auto': variant === 'hero',
      'mt-6': variant === 'android'
    }"
  >
    <div class="flex items-start gap-3 mb-4">
      <span
        class="material-symbols-outlined text-[26px]"
        :class="variant === 'android' ? 'text-tertiary' : 'text-primary'"
      >{{ variant === 'android' ? 'android' : 'mark_email_read' }}</span>
      <div class="flex-1">
        <h3 class="text-lg md:text-xl font-bold text-on-surface font-headline">
          {{ variant === 'android' ? $t('waitlist.androidTitle') : $t('waitlist.title') }}
        </h3>
        <p class="text-sm text-on-surface-variant mt-1">
          {{ variant === 'android' ? $t('waitlist.androidLead') : $t('waitlist.lead') }}
        </p>
      </div>
    </div>

    <form
      v-if="status === 'idle' || status === 'submitting' || status === 'error'"
      @submit.prevent="submit"
      class="flex flex-col sm:flex-row gap-3"
    >
      <input
        v-model="email"
        type="email"
        required
        autocomplete="email"
        :placeholder="$t('waitlist.emailPlaceholder')"
        class="flex-1 bg-surface-container border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface focus:outline-none focus:border-primary transition-colors"
        :disabled="status === 'submitting'"
      />
      <button
        type="submit"
        :disabled="status === 'submitting'"
        class="bg-primary hover:bg-primary/90 disabled:bg-primary/40 disabled:cursor-not-allowed text-on-primary font-semibold rounded-lg px-6 py-3 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
      >
        <span v-if="status === 'submitting'" class="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
        {{ ctaLabel }}
      </button>
    </form>

    <p v-if="status === 'error'" class="mt-3 text-sm text-error">
      {{ errorMessage }}
    </p>

    <div
      v-if="status === 'success' || status === 'already'"
      class="bg-tertiary/10 border border-tertiary/30 rounded-lg p-4 text-sm flex items-start gap-3"
    >
      <span class="material-symbols-outlined text-tertiary text-[20px] shrink-0 mt-0.5">check_circle</span>
      <div class="flex-1">
        <p class="text-on-surface font-medium">
          {{ status === 'already' ? $t('waitlist.alreadyTitle') : $t('waitlist.successTitle') }}
        </p>
        <p class="text-on-surface-variant mt-1">
          {{ status === 'already' ? $t('waitlist.alreadyBody') : $t('waitlist.successBody') }}
        </p>
        <button
          @click="reset"
          class="mt-2 text-primary hover:underline text-xs"
        >{{ $t('waitlist.useDifferent') }}</button>
      </div>
    </div>

    <p class="text-xs text-on-surface-variant mt-4">
      {{ $t('waitlist.disclaimer') }}
      <RouterLink to="/privacy" class="text-primary hover:underline">
        {{ $t('waitlist.privacyLink') }}
      </RouterLink>
    </p>
  </div>
</template>
