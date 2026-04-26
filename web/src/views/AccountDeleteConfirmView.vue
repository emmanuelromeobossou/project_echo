<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const route = useRoute()

const apiBase = import.meta.env.VITE_API_URL || ''

const email = ref('')
const code = ref('')
const submitting = ref(false)
const error = ref('')
const done = ref(false)

const canSubmit = computed(() =>
  email.value.includes('@') &&
  /^\d{6}$/.test(code.value) &&
  !submitting.value
)

onMounted(() => {
  const qEmail = route.query.email
  if (typeof qEmail === 'string' && qEmail.includes('@')) email.value = qEmail.toLowerCase()
})

async function submit() {
  if (!canSubmit.value) return
  error.value = ''
  submitting.value = true
  try {
    const res = await fetch(`${apiBase}/api/account/delete/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.value.trim().toLowerCase(),
        code: code.value.trim()
      })
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(body.message || t('accountDelete.errors.generic'))
    }
    done.value = true
  } catch (err) {
    error.value = err.message || t('accountDelete.errors.network')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="pt-4 pb-24 px-6 md:px-12 lg:px-24 max-w-2xl mx-auto">
    <header class="mb-10">
      <div class="inline-flex items-center gap-2 bg-error/15 text-error px-4 py-1.5 rounded-full text-sm font-medium mb-4">
        <span class="material-symbols-outlined text-[18px]">verified</span>
        {{ $t('accountDeleteConfirm.badge') }}
      </div>
      <h1 class="text-4xl lg:text-5xl font-bold tracking-tight font-headline">
        {{ $t('accountDeleteConfirm.title') }}
      </h1>
      <p class="text-lg text-on-surface-variant mt-4">{{ $t('accountDeleteConfirm.lead') }}</p>
    </header>

    <div v-if="!done" class="bg-surface-container-lowest border border-outline-variant/15 rounded-2xl p-8 space-y-6">
      <form @submit.prevent="submit" class="space-y-5">
        <div>
          <label for="cemail" class="block text-sm font-medium text-on-surface mb-2">
            {{ $t('accountDelete.emailLabel') }}
          </label>
          <input
            id="cemail"
            v-model="email"
            type="email"
            required
            autocomplete="email"
            class="w-full bg-surface-container border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <div>
          <label for="code" class="block text-sm font-medium text-on-surface mb-2">
            {{ $t('accountDeleteConfirm.codeLabel') }}
          </label>
          <input
            id="code"
            v-model="code"
            type="text"
            inputmode="numeric"
            pattern="[0-9]{6}"
            maxlength="6"
            required
            autocomplete="one-time-code"
            placeholder="000000"
            class="w-full bg-surface-container border border-outline-variant/30 rounded-lg px-4 py-4 text-on-surface text-center text-3xl tracking-[0.5em] font-mono focus:outline-none focus:border-error transition-colors"
          />
          <p class="text-xs text-on-surface-variant mt-2">{{ $t('accountDeleteConfirm.codeHint') }}</p>
        </div>

        <div v-if="error" class="bg-error/10 border border-error/30 text-error text-sm px-4 py-3 rounded-lg">
          {{ error }}
        </div>

        <button
          type="submit"
          :disabled="!canSubmit"
          class="w-full bg-error hover:bg-error/90 disabled:bg-error/40 disabled:cursor-not-allowed text-on-error font-semibold rounded-lg px-6 py-4 transition-colors flex items-center justify-center gap-2"
        >
          <span v-if="submitting" class="material-symbols-outlined animate-spin">progress_activity</span>
          <span v-else class="material-symbols-outlined text-[18px]">delete_forever</span>
          {{ submitting ? $t('accountDeleteConfirm.deleting') : $t('accountDeleteConfirm.submit') }}
        </button>
      </form>

      <p class="text-xs text-on-surface-variant text-center pt-2 border-t border-outline-variant/15">
        {{ $t('accountDeleteConfirm.resend') }}
        <RouterLink to="/account/delete" class="text-primary hover:underline">
          {{ $t('accountDeleteConfirm.resendLink') }}
        </RouterLink>
      </p>
    </div>

    <div v-else class="bg-surface-container-lowest border border-outline-variant/15 rounded-2xl p-10 text-center space-y-6">
      <div class="w-20 h-20 rounded-full bg-tertiary/20 text-tertiary flex items-center justify-center mx-auto">
        <span class="material-symbols-outlined text-[44px]">task_alt</span>
      </div>
      <div>
        <h2 class="text-3xl font-bold text-on-surface mb-2">{{ $t('accountDeleteConfirm.doneTitle') }}</h2>
        <p class="text-on-surface-variant">{{ $t('accountDeleteConfirm.doneBody') }}</p>
      </div>
      <div class="bg-surface-container rounded-lg p-4 text-sm text-on-surface-variant text-left">
        <p class="font-semibold text-on-surface mb-2">{{ $t('accountDeleteConfirm.deletedTitle') }}</p>
        <ul class="list-disc pl-5 space-y-1">
          <li>{{ $t('accountDeleteConfirm.deleted.l1') }}</li>
          <li>{{ $t('accountDeleteConfirm.deleted.l2') }}</li>
          <li>{{ $t('accountDeleteConfirm.deleted.l3') }}</li>
          <li>{{ $t('accountDeleteConfirm.deleted.l4') }}</li>
        </ul>
      </div>
      <RouterLink
        to="/"
        class="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-on-primary font-semibold rounded-lg px-6 py-3 transition-colors"
      >
        <span class="material-symbols-outlined text-[18px]">home</span>
        {{ $t('accountDeleteConfirm.home') }}
      </RouterLink>
    </div>
  </main>
</template>
