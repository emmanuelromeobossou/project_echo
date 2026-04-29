<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '@/lib/supabase.js'

const router = useRouter()
const email = ref('')

async function load() {
  const { data } = await supabase.auth.getSession()
  email.value = data?.session?.user?.email || ''
}

async function signOut() {
  await supabase.auth.signOut()
  router.replace({ name: 'admin-login' })
}

onMounted(load)
</script>

<template>
  <header class="bg-surface-container-low border-b border-outline-variant/15 px-6 py-3 flex items-center justify-between sticky top-0 z-10 backdrop-blur-md">
    <div class="flex items-center gap-3">
      <span class="material-symbols-outlined text-primary text-[20px]">admin_panel_settings</span>
      <span class="font-semibold text-on-surface text-sm">Admin Echo</span>
      <RouterLink
        to="/admin/waitlist"
        class="ml-4 text-sm text-on-surface-variant hover:text-on-surface transition-colors"
      >Waitlist</RouterLink>
    </div>
    <div class="flex items-center gap-3 text-sm">
      <span class="text-on-surface-variant hidden md:inline">{{ email }}</span>
      <button
        @click="signOut"
        class="text-on-surface-variant hover:text-error flex items-center gap-1.5 transition-colors"
      >
        <span class="material-symbols-outlined text-[16px]">logout</span>
        <span class="hidden sm:inline">{{ $t('admin.signOut') }}</span>
      </button>
    </div>
  </header>
</template>
