import { createRouter, createWebHistory } from 'vue-router'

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
  }
]

export default createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})
