const { createClient } = require('@supabase/supabase-js')

// Lazy singleton — built on first request so the server starts even when
// SUPABASE_URL/ANON_KEY aren't yet configured locally. Verification happens
// via Supabase's auth API, which works regardless of the JWT signing algo
// (HS256, RS256, ES256). New Supabase projects default to ES256, so the old
// jsonwebtoken-based verification path didn't work for them.
let supabaseClient = null
function getSupabase() {
  if (supabaseClient) return supabaseClient
  const url = process.env.SUPABASE_URL
  const anonKey = process.env.SUPABASE_ANON_KEY
  if (!url || !anonKey) {
    throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be set for admin middleware')
  }
  supabaseClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
  return supabaseClient
}

async function adminMiddleware(req, res, next) {
  const header = req.headers.authorization || ''
  const match = header.match(/^Bearer\s+(.+)$/i)
  if (!match) {
    return res.status(401).json({ error: 'unauthorized', message: 'Missing bearer token' })
  }
  const token = match[1].trim()

  let supabase
  try {
    supabase = getSupabase()
  } catch (err) {
    console.error('[admin]', err.message)
    return res.status(500).json({ error: 'server_misconfigured' })
  }

  // Ask Supabase to validate the JWT and return the user. Single round-trip
  // that covers signature, expiry, and revocation status.
  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data?.user) {
    return res.status(401).json({
      error: 'invalid_token',
      message: error?.message || 'Token rejected by Supabase'
    })
  }

  const email = String(data.user.email || '').trim().toLowerCase()
  const allowlist = String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)

  if (!email || !allowlist.includes(email)) {
    return res.status(403).json({ error: 'forbidden', message: 'Not an admin' })
  }

  req.admin = { email, sub: data.user.id }
  next()
}

module.exports = adminMiddleware
