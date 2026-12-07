// Dec 7 (Jade): email links (confirm your email, reset your password) stop
// working after about a day, or once they've been used. Supabase then sends
// people back to the app with an error in the address (#error_code=otp_expired).
// Before, that dropped them on the Welcome page with no word about what went
// wrong, or left the reset page saying "Loading..." forever.
//
// This runs once, before the app draws (main.jsx imports it first). It reads the
// error, clears it from the address, and sends the person to a page that says
// what happened and how to get a new link:
//   reset links -> /login?link=reset    everything else -> /login?link=expired
function check() {
  try {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const query = new URLSearchParams(window.location.search)
    const code = hash.get('error_code') || query.get('error_code') || hash.get('error') || query.get('error')
    if (!code) return
    const wasReset = window.location.pathname.startsWith('/reset-password') || /recover/i.test(hash.get('type') || query.get('type') || '')
    window.history.replaceState(null, '', '/login?link=' + (wasReset ? 'reset' : 'expired'))
  } catch { /* old browser: nothing to do */ }
}
check()
