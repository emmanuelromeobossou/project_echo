import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// We export a real client when configured, and a tiny stub otherwise so the
// site keeps building if someone clones the repo without filling .env. The
// stub returns a friendly error from every call so failures surface as
// "supabase-not-configured" instead of "Cannot read properties of undefined".
function createStub() {
  const stubError = { message: 'supabase-not-configured', code: 'CONFIG_MISSING' }
  const stubResult = (data = null) => Promise.resolve({ data, error: stubError })
  return {
    from() {
      return {
        insert: () => stubResult(),
        select: () => stubResult([]),
        update: () => stubResult(),
        order: function () { return this },
        eq: function () { return this },
        in: function () { return this }
      }
    },
    auth: {
      signInWithOtp: () => stubResult(),
      signOut: () => stubResult(),
      getSession: () => Promise.resolve({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
    },
    isStub: true
  }
}

export const supabase = url && anonKey
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    })
  : createStub()

export const isSupabaseConfigured = !supabase.isStub

/**
 * Returns the comma-separated VITE_ADMIN_EMAILS env var as a lowercase Set
 * for fast membership checks. Used by the router guard and AdminWaitlistView.
 */
export function getAdminEmails() {
  const raw = import.meta.env.VITE_ADMIN_EMAILS || ''
  return new Set(
    raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
  )
}
