<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { supabase, getAdminEmails } from '@/lib/supabase.js'
import AdminNav from '@/components/AdminNav.vue'

const router = useRouter()
const { t } = useI18n()

const apiBase = import.meta.env.VITE_API_URL || ''

const rows = ref([])
const loading = ref(true)
const error = ref('')
const selected = ref(new Set())
const notifying = ref(false)
const notifyResult = ref(null) // { sent, failed, counts }
const accessToken = ref('')

async function ensureAdmin() {
  const { data } = await supabase.auth.getSession()
  const session = data?.session
  if (!session?.user?.email) {
    router.replace({ name: 'admin-login' })
    return false
  }
  const allowed = getAdminEmails()
  if (allowed.size > 0 && !allowed.has(session.user.email.toLowerCase())) {
    await supabase.auth.signOut()
    router.replace({ name: 'admin-login' })
    return false
  }
  accessToken.value = session.access_token || ''
  return true
}

async function loadRows() {
  loading.value = true
  error.value = ''
  const { data, error: err } = await supabase
    .from('waitlist')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500)
  if (err) {
    error.value = err.message
    loading.value = false
    return
  }
  rows.value = data || []
  loading.value = false
}

async function toggleAdded(row) {
  const next = !row.added_to_play_console
  const { error: err } = await supabase
    .from('waitlist')
    .update({
      added_to_play_console: next,
      added_to_play_console_at: next ? new Date().toISOString() : null
    })
    .eq('id', row.id)
  if (!err) {
    row.added_to_play_console = next
    row.added_to_play_console_at = next ? new Date().toISOString() : null
  } else {
    error.value = err.message
  }
}

function toggleSelect(id) {
  const next = new Set(selected.value)
  next.has(id) ? next.delete(id) : next.add(id)
  selected.value = next
}

// Any row that hasn't been notified yet is selectable. The "added to Play
// Console" toggle is now informational only — the notify action will mark it
// as added automatically, since by definition you only notify a tester after
// adding them to the Play Console testers list.
const selectableIds = computed(() =>
  rows.value.filter((r) => !r.notified_at).map((r) => r.id)
)

const allSelectableSelected = computed(() =>
  selectableIds.value.length > 0 &&
  selectableIds.value.every((id) => selected.value.has(id))
)

function toggleSelectAll() {
  selected.value = allSelectableSelected.value ? new Set() : new Set(selectableIds.value)
}

const selectedRows = computed(() => rows.value.filter((r) => selected.value.has(r.id)))

async function notifySelected() {
  if (selected.value.size === 0) return
  notifying.value = true
  notifyResult.value = null
  error.value = ''

  const emails = selectedRows.value.map((r) => r.email)

  try {
    // Re-fetch the session right before the call. The Supabase SDK
    // auto-refreshes tokens in the background, so the value cached at mount
    // time can be stale (or briefly empty during a refresh). Always read the
    // freshest token to avoid a 401 on otherwise-valid sessions.
    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData?.session?.access_token
    if (!token) {
      router.replace({ name: 'admin-login' })
      return
    }

    const res = await fetch(`${apiBase}/api/admin/waitlist/notify-batch`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ emails })
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(body.message || `Backend ${res.status}`)
    }

    // Mark every successfully-emailed row as both "added to Play Console"
    // and "notified". The two flags now move together — the dashboard no
    // longer requires manually toggling "added" before being able to send.
    const sentEmails = new Set(body.sent || [])
    const sentIds = selectedRows.value
      .filter((r) => sentEmails.has(r.email))
      .map((r) => r.id)
    if (sentIds.length > 0) {
      const now = new Date().toISOString()
      const { error: updateErr } = await supabase
        .from('waitlist')
        .update({
          notified_at: now,
          added_to_play_console: true,
          added_to_play_console_at: now
        })
        .in('id', sentIds)
      if (updateErr) {
        // Don't fail the whole flow — the email is already sent. Just
        // surface the warning so the admin knows the dashboard might be
        // out of sync until the next reload.
        error.value = `Mail envoyé mais mise à jour Supabase échouée : ${updateErr.message}`
      }
    }

    notifyResult.value = body
    selected.value = new Set()
    await loadRows()
  } catch (err) {
    error.value = err.message || 'notify_failed'
  } finally {
    notifying.value = false
  }
}

function formatDate(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  } catch { return iso }
}

onMounted(async () => {
  if (await ensureAdmin()) await loadRows()
})
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <AdminNav />
    <main class="flex-1 px-6 md:px-10 py-6 max-w-7xl w-full mx-auto">
      <div class="flex items-end justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 class="text-2xl font-bold tracking-tight font-headline">{{ $t('admin.list.title') }}</h1>
          <p class="text-sm text-on-surface-variant mt-1">
            {{ rows.length }} {{ $t('admin.list.signups') }}
          </p>
        </div>
        <button
          @click="notifySelected"
          :disabled="selected.size === 0 || notifying"
          class="bg-primary hover:bg-primary/90 disabled:bg-primary/30 disabled:cursor-not-allowed text-on-primary font-semibold rounded-lg px-5 py-2.5 transition-colors flex items-center gap-2"
        >
          <span v-if="notifying" class="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
          <span v-else class="material-symbols-outlined text-[18px]">send</span>
          {{ notifying ? $t('admin.list.notifying') : $t('admin.list.notifySelected', { n: selected.size }) }}
        </button>
      </div>

      <div v-if="notifyResult" class="bg-tertiary/10 border border-tertiary/30 rounded-lg p-4 mb-4">
        <p class="text-sm font-medium text-on-surface">
          {{ $t('admin.list.notifyDone', { sent: notifyResult.counts.sent, failed: notifyResult.counts.failed }) }}
        </p>
        <p v-if="notifyResult.failed?.length" class="text-xs text-on-surface-variant mt-1">
          {{ $t('admin.list.failedList') }} {{ notifyResult.failed.map(f => f.email).join(', ') }}
        </p>
      </div>

      <div v-if="error" class="bg-error/10 border border-error/30 text-error text-sm rounded-lg p-3 mb-4">
        {{ error }}
      </div>

      <div v-if="loading" class="text-on-surface-variant text-sm py-8 text-center">
        {{ $t('admin.list.loading') }}
      </div>

      <div v-else-if="rows.length === 0" class="bg-surface-container-low border border-outline-variant/15 rounded-xl p-10 text-center">
        <span class="material-symbols-outlined text-[42px] text-outline">mail</span>
        <p class="text-on-surface mt-3 font-medium">{{ $t('admin.list.empty') }}</p>
      </div>

      <div v-else class="bg-surface-container-lowest border border-outline-variant/15 rounded-xl overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="bg-surface-container border-b border-outline-variant/15">
              <tr class="text-left text-on-surface-variant">
                <th class="px-3 py-3 w-10">
                  <input
                    type="checkbox"
                    :checked="allSelectableSelected"
                    :disabled="selectableIds.length === 0"
                    @change="toggleSelectAll"
                    class="accent-primary cursor-pointer"
                  />
                </th>
                <th class="px-3 py-3">{{ $t('admin.list.col.email') }}</th>
                <th class="px-3 py-3">{{ $t('admin.list.col.lang') }}</th>
                <th class="px-3 py-3">{{ $t('admin.list.col.signedUp') }}</th>
                <th class="px-3 py-3">{{ $t('admin.list.col.added') }}</th>
                <th class="px-3 py-3">{{ $t('admin.list.col.notified') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline-variant/10">
              <tr
                v-for="row in rows"
                :key="row.id"
                class="hover:bg-surface-container/50 transition-colors"
              >
                <td class="px-3 py-3">
                  <input
                    type="checkbox"
                    :checked="selected.has(row.id)"
                    :disabled="!!row.notified_at"
                    @change="toggleSelect(row.id)"
                    class="accent-primary cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                    :title="row.notified_at ? $t('admin.list.tipAlreadyNotified') : ''"
                  />
                </td>
                <td class="px-3 py-3 text-on-surface font-mono text-xs">{{ row.email }}</td>
                <td class="px-3 py-3 text-on-surface-variant uppercase text-xs">{{ row.language }}</td>
                <td class="px-3 py-3 text-on-surface-variant text-xs whitespace-nowrap">{{ formatDate(row.created_at) }}</td>
                <td class="px-3 py-3">
                  <button
                    @click="toggleAdded(row)"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors"
                    :class="row.added_to_play_console
                      ? 'bg-tertiary/20 text-tertiary hover:bg-tertiary/30'
                      : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'"
                  >
                    <span class="material-symbols-outlined text-[14px]">
                      {{ row.added_to_play_console ? 'check' : 'add' }}
                    </span>
                    {{ row.added_to_play_console ? $t('admin.list.added') : $t('admin.list.toggleAdd') }}
                  </button>
                </td>
                <td class="px-3 py-3">
                  <span
                    v-if="row.notified_at"
                    class="inline-flex items-center gap-1.5 text-xs text-tertiary"
                  >
                    <span class="material-symbols-outlined text-[14px]">mark_email_read</span>
                    {{ formatDate(row.notified_at) }}
                  </span>
                  <span v-else class="text-on-surface-variant text-xs">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  </div>
</template>
