<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const router = useRouter()

const apiBase = import.meta.env.VITE_API_URL || ''

const email = ref('')
const confirm1 = ref(false)
const confirm2 = ref(false)
const submitting = ref(false)
const error = ref('')
const success = ref(false)

const canSubmit = computed(() =>
  email.value.includes('@') && confirm1.value && confirm2.value && !submitting.value
)

async function submit() {
  if (!canSubmit.value) return
  error.value = ''
  submitting.value = true
  try {
    const res = await fetch(`${apiBase}/api/account/delete/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.value.trim().toLowerCase() })
    })
    if (!res.ok && res.status !== 202) {
      const body = await res.json().catch(() => ({}))
      throw new Error(body.message || t('accountDelete.errors.generic'))
    }
    success.value = true
  } catch (err) {
    error.value = err.message || t('accountDelete.errors.network')
  } finally {
    submitting.value = false
  }
}

function goConfirm() {
  router.push({ name: 'account-delete-confirm', query: { email: email.value.trim().toLowerCase() } })
}
</script>

<template>
  <main class="pt-4 pb-24 px-6 md:px-12 lg:px-24 max-w-2xl mx-auto">
    <header class="mb-10">
      <div class="inline-flex items-center gap-2 bg-error/15 text-error px-4 py-1.5 rounded-full text-sm font-medium mb-4">
        <span class="material-symbols-outlined text-[18px]">delete_forever</span>
        {{ $t('accountDelete.badge') }}
      </div>
      <h1 class="text-4xl lg:text-5xl font-bold tracking-tight font-headline">
        {{ $t('accountDelete.title') }}
      </h1>
      <p class="text-lg text-on-surface-variant mt-4">{{ $t('accountDelete.lead') }}</p>
    </header>

    <div v-if="!success" class="bg-surface-container-lowest border border-outline-variant/15 rounded-2xl p-8 space-y-6">
      <div class="bg-error/10 border border-error/30 rounded-xl p-4">
        <p class="text-sm text-on-surface font-semibold mb-2">
          <span class="material-symbols-outlined text-[18px] align-[-4px] mr-1 text-error">warning</span>
          {{ $t('accountDelete.warningTitle') }}
        </p>
        <ul class="text-sm text-on-surface-variant space-y-1.5 pl-5 list-disc">
          <li>{{ $t('accountDelete.warn.l1') }}</li>
          <li>{{ $t('accountDelete.warn.l2') }}</li>
          <li>{{ $t('accountDelete.warn.l3') }}</li>
          <li>{{ $t('accountDelete.warn.l4') }}</li>
        </ul>
      </div>

      <form @submit.prevent="submit" class="space-y-5">
        <div>
          <label for="email" class="block text-sm font-medium text-on-surface mb-2">
            {{ $t('accountDelete.emailLabel') }}
          </label>
          <input
            id="email"
            v-model="email"
            type="email"
            required
            autocomplete="email"
            :placeholder="$t('accountDelete.emailPlaceholder')"
            class="w-full bg-surface-container border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <label class="flex items-start gap-3 cursor-pointer">
          <input v-model="confirm1" type="checkbox" class="mt-1 w-4 h-4 accent-error" />
          <span class="text-sm text-on-surface-variant">{{ $t('accountDelete.consent1') }}</span>
        </label>

        <label class="flex items-start gap-3 cursor-pointer">
          <input v-model="confirm2" type="checkbox" class="mt-1 w-4 h-4 accent-error" />
          <span class="text-sm text-on-surface-variant">{{ $t('accountDelete.consent2') }}</span>
        </label>

        <div v-if="error" class="bg-error/10 border border-error/30 text-error text-sm px-4 py-3 rounded-lg">
          {{ error }}
        </div>

        <button
          type="submit"
          :disabled="!canSubmit"
          class="w-full bg-error hover:bg-error/90 disabled:bg-error/40 disabled:cursor-not-allowed text-on-error font-semibold rounded-lg px-6 py-3 transition-colors flex items-center justify-center gap-2"
        >
          <span v-if="submitting" class="material-symbols-outlined animate-spin">progress_activity</span>
          <span v-else class="material-symbols-outlined text-[18px]">mail</span>
          {{ submitting ? $t('accountDelete.sending') : $t('accountDelete.submit') }}
        </button>
      </form>

      <p class="text-xs text-on-surface-variant text-center pt-2 border-t border-outline-variant/15">
        {{ $t('accountDelete.footer') }}
        <RouterLink to="/privacy" class="text-primary hover:underline">{{ $t('accountDelete.privacyLink') }}</RouterLink>
      </p>
    </div>

    <div v-else class="bg-surface-container-lowest border border-outline-variant/15 rounded-2xl p-8 text-center space-y-6">
      <div class="w-16 h-16 rounded-full bg-tertiary/20 text-tertiary flex items-center justify-center mx-auto">
        <span class="material-symbols-outlined text-[36px]">mark_email_read</span>
      </div>
      <div>
        <h2 class="text-2xl font-bold text-on-surface mb-2">{{ $t('accountDelete.sentTitle') }}</h2>
        <p class="text-on-surface-variant">{{ $t('accountDelete.sentBody', { email: email }) }}</p>
      </div>
      <div class="bg-surface-container rounded-lg p-4 text-sm text-on-surface-variant text-left">
        <p class="font-semibold text-on-surface mb-2">{{ $t('accountDelete.nextTitle') }}</p>
        <ol class="list-decimal pl-5 space-y-1">
          <li>{{ $t('accountDelete.next.l1') }}</li>
          <li>{{ $t('accountDelete.next.l2') }}</li>
          <li>{{ $t('accountDelete.next.l3') }}</li>
        </ol>
      </div>
      <button
        @click="goConfirm"
        class="w-full bg-primary hover:bg-primary/90 text-on-primary font-semibold rounded-lg px-6 py-3 transition-colors"
      >
        {{ $t('accountDelete.goConfirm') }}
      </button>
    </div>
  </main>
</template>
