<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { supabase, getAdminEmails } from '@/lib/supabase.js'

const router = useRouter()
const email = ref('')
const status = ref('idle') // idle | submitting | sent | error
const errorMessage = ref('')

async function checkExisting() {
  const { data } = await supabase.auth.getSession()
  const session = data?.session
  if (session?.user?.email) {
    const allowed = getAdminEmails()
    if (allowed.has(session.user.email.toLowerCase())) {
      router.replace({ name: 'admin-waitlist' })
    }
  }
}

async function submit() {
  const value = email.value.trim().toLowerCase()
  if (!value || !value.includes('@')) {
    status.value = 'error'
    errorMessage.value = 'Email invalide.'
    return
  }
  // Local allowlist check first — no point sending a magic link to an email
  // that the RLS policy will reject afterwards. Saves a round-trip and avoids
  // accidentally helping non-admins enumerate the admin endpoint.
  const allowed = getAdminEmails()
  if (allowed.size > 0 && !allowed.has(value)) {
    status.value = 'error'
    errorMessage.value = 'Cette adresse n’est pas administratrice.'
    return
  }

  status.value = 'submitting'
  errorMessage.value = ''
  const redirectTo = `${window.location.origin}/admin/waitlist`
  const { error } = await supabase.auth.signInWithOtp({
    email: value,
    options: { emailRedirectTo: redirectTo }
  })
  if (error) {
    status.value = 'error'
    errorMessage.value = error.message
    return
  }
  status.value = 'sent'
}

onMounted(checkExisting)
</script>

<template>
  <main class="min-h-[calc(100vh-12rem)] px-6 md:px-12 lg:px-24 py-10 max-w-7xl mx-auto w-full">
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

      <!-- Form column -->
      <div class="order-2 lg:order-1">
        <div class="inline-flex items-center gap-2 bg-primary/15 text-primary px-4 py-1.5 rounded-full text-sm font-medium mb-6">
          <span class="material-symbols-outlined text-[18px]">admin_panel_settings</span>
          Admin
        </div>
        <h1 class="text-4xl lg:text-5xl font-bold tracking-tight font-headline mb-4">
          {{ $t('admin.login.title') }}
        </h1>
        <p class="text-lg text-on-surface-variant mb-10 max-w-md">{{ $t('admin.login.lead') }}</p>

        <div class="bg-surface-container-lowest border border-outline-variant/15 rounded-2xl p-8 max-w-md">
          <form v-if="status !== 'sent'" @submit.prevent="submit" class="space-y-5">
            <div>
              <label for="adminEmail" class="block text-sm font-medium text-on-surface mb-2">
                {{ $t('admin.login.emailLabel') }}
              </label>
              <input
                id="adminEmail"
                v-model="email"
                type="email"
                autocomplete="email"
                required
                placeholder="admin@echo.app"
                class="w-full bg-surface-container border border-outline-variant/30 rounded-lg px-4 py-3 text-on-surface focus:outline-none focus:border-primary transition-colors"
                :disabled="status === 'submitting'"
              />
            </div>

            <div v-if="status === 'error'" class="bg-error/10 border border-error/30 text-error text-sm px-4 py-3 rounded-lg">
              {{ errorMessage }}
            </div>

            <button
              type="submit"
              :disabled="status === 'submitting'"
              class="w-full bg-primary hover:bg-primary/90 disabled:bg-primary/40 text-on-primary font-semibold rounded-lg px-6 py-3 transition-colors flex items-center justify-center gap-2"
            >
              <span v-if="status === 'submitting'" class="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
              <span v-else class="material-symbols-outlined text-[18px]">link</span>
              {{ status === 'submitting' ? $t('admin.login.sending') : $t('admin.login.submit') }}
            </button>
          </form>

          <div v-else class="text-center space-y-4 py-2">
            <div class="w-14 h-14 rounded-full bg-tertiary/20 text-tertiary flex items-center justify-center mx-auto">
              <span class="material-symbols-outlined text-[28px]">mark_email_read</span>
            </div>
            <h2 class="text-xl font-bold text-on-surface">{{ $t('admin.login.sentTitle') }}</h2>
            <p class="text-on-surface-variant text-sm">
              {{ $t('admin.login.sentBody', { email }) }}
            </p>
            <button
              @click="status = 'idle'"
              class="text-primary hover:underline text-sm"
            >{{ $t('admin.login.resend') }}</button>
          </div>
        </div>
      </div>

      <!-- Side panel: capabilities + visual -->
      <aside class="order-1 lg:order-2 relative">
        <div class="absolute inset-0 bg-primary/10 rounded-3xl blur-3xl pointer-events-none"></div>
        <div class="relative bg-gradient-to-br from-surface-container-low to-surface-container rounded-3xl p-8 lg:p-10 border border-outline-variant/10">
          <div class="flex items-center gap-3 mb-6">
            <div class="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <span class="material-symbols-outlined text-primary text-[22px]">workspace_premium</span>
            </div>
            <h2 class="text-xl font-bold text-on-surface">{{ $t('admin.login.panel.title') }}</h2>
          </div>

          <ul class="space-y-4">
            <li class="flex gap-3">
              <span class="material-symbols-outlined text-tertiary text-[20px] mt-0.5 shrink-0">groups</span>
              <div>
                <p class="text-sm font-semibold text-on-surface">{{ $t('admin.login.panel.f1Title') }}</p>
                <p class="text-sm text-on-surface-variant">{{ $t('admin.login.panel.f1Body') }}</p>
              </div>
            </li>
            <li class="flex gap-3">
              <span class="material-symbols-outlined text-tertiary text-[20px] mt-0.5 shrink-0">checklist</span>
              <div>
                <p class="text-sm font-semibold text-on-surface">{{ $t('admin.login.panel.f2Title') }}</p>
                <p class="text-sm text-on-surface-variant">{{ $t('admin.login.panel.f2Body') }}</p>
              </div>
            </li>
            <li class="flex gap-3">
              <span class="material-symbols-outlined text-tertiary text-[20px] mt-0.5 shrink-0">forward_to_inbox</span>
              <div>
                <p class="text-sm font-semibold text-on-surface">{{ $t('admin.login.panel.f3Title') }}</p>
                <p class="text-sm text-on-surface-variant">{{ $t('admin.login.panel.f3Body') }}</p>
              </div>
            </li>
            <li class="flex gap-3">
              <span class="material-symbols-outlined text-tertiary text-[20px] mt-0.5 shrink-0">verified_user</span>
              <div>
                <p class="text-sm font-semibold text-on-surface">{{ $t('admin.login.panel.f4Title') }}</p>
                <p class="text-sm text-on-surface-variant">{{ $t('admin.login.panel.f4Body') }}</p>
              </div>
            </li>
          </ul>

          <div class="mt-8 pt-6 border-t border-outline-variant/10 flex items-center gap-2 text-xs text-on-surface-variant">
            <span class="material-symbols-outlined text-[14px]">lock</span>
            {{ $t('admin.login.panel.security') }}
          </div>
        </div>
      </aside>

    </div>
  </main>
</template>
