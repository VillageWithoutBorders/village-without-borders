// First run: should this person see the "Keep VWB one tap away" screen?
// See components/FirstInstall.jsx. Once per device, a new account's first 14 days,
// never when VWB is already opened from the home screen.

const SEEN_KEY = 'vwb_first_install_seen'
const NEW_DAYS = 14

function openedFromHomeScreen() {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
  } catch { return false }
}

export function needsFirstInstall(user) {
  if (!user || openedFromHomeScreen()) return false
  try { if (localStorage.getItem(SEEN_KEY)) return false } catch { return false }
  const made = Date.parse(user.created_at || '')
  if (!made) return false
  return Date.now() - made < NEW_DAYS * 24 * 60 * 60 * 1000
}

export function markFirstInstallSeen() {
  try { localStorage.setItem(SEEN_KEY, Date.now().toString()) } catch { /* private mode: shows again next time */ }
}
