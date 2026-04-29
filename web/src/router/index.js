import { createRouter, createWebHistory } from 'vue-router'
import { supabase, getAdminEmails } from '@/lib/supabase.js'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue')
  },
  {
    path: '/pricing',
    name: 'pricing',
    component: () => import('@/views/PricingView.vue')
  },
  {
    path: '/download',
    name: 'download',
    component: () => import('@/views/DownloadView.vue')
  },
  {
    path: '/privacy',
    name: 'privacy',
    component: () => import('@/views/PrivacyView.vue')
  },
  {
    path: '/cookies',
    name: 'cookies',
    component: () => import('@/views/CookiesView.vue')
  },
  {
    path: '/terms',
    name: 'terms',
    component: () => import('@/views/TermsView.vue')
  },
  {
    path: '/legal',
    name: 'legal',
    component: () => import('@/views/LegalView.vue')
  },
  {
    path: '/account/delete',
    name: 'account-delete',
    component: () => import('@/views/AccountDeleteView.vue')
  },
  {
    path: '/account/delete/confirm',
    name: 'account-delete-confirm',
    component: () => import('@/views/AccountDeleteConfirmView.vue')
  },
  {
    path: '/admin/login',
    name: 'admin-login',
    component: () => import('@/views/AdminLoginView.vue')
  },
  {
    path: '/admin/waitlist',
    name: 'admin-waitlist',
    component: () => import('@/views/AdminWaitlistView.vue'),
    meta: { requiresAdmin: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

// Admin guard. AdminWaitlistView also re-checks on mount, so this is the
// quick redirect path that avoids loading the heavy view chunk for anonymous
// users — and short-circuits the navigation to /admin/login if the visitor
// isn't an admin.
router.beforeEach(async (to) => {
  if (!to.meta?.requiresAdmin) return true
  try {
    const { data } = await supabase.auth.getSession()
    const email = data?.session?.user?.email?.toLowerCase()
    if (!email) return { name: 'admin-login' }
    const allowed = getAdminEmails()
    if (allowed.size > 0 && !allowed.has(email)) return { name: 'admin-login' }
    return true
  } catch {
    return { name: 'admin-login' }
  }
})

export default router
