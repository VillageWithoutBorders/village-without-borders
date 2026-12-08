import { useState, useEffect, useCallback } from 'react'

// Shared install-prompt detection, used by both InstallBanner (the
// dismissible one-time nudge on the Dashboard) and LogoMenu (the permanent
// "Install app" item in the header menu), so there's one place that listens
// for the browser's install prompt and knows whether the app is already
// installed, instead of two components each carrying their own copy of this
// logic.
//
// canInstall only ever becomes true on browsers that fire
// beforeinstallprompt (Chrome/Edge/most Android browsers) once the page
// meets their installability criteria. iOS Safari never fires it at all --
// there's no programmatic install there, only the manual Share > Add to
// Home Screen flow -- and some desktop browsers (Firefox, some Safari
// versions) don't support an install prompt either. Callers should treat
// !canInstall as "show instructions" rather than "hide the option", since
// the browser not having offered a prompt yet doesn't mean installing is
// impossible.
// Dec 8 (Jade, on Brave): the browser fires beforeinstallprompt ONCE, early
// in the page load. Listening only while an install screen is open missed it
// whenever that screen came later (like after the guidelines at sign-up), so
// the one-tap button never showed. Now the event is caught as soon as this
// file loads (main.jsx imports it first) and kept for whichever screen asks.
let savedPrompt = null
let installedNow = false
const listeners = new Set()
function tell() { listeners.forEach((fn) => fn()) }
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); savedPrompt = e; tell() })
  window.addEventListener('appinstalled', () => { savedPrompt = null; installedNow = true; tell() })
}

export function useInstallPrompt() {
  const [, setTick] = useState(0)
  const [isStandalone, setIsStandalone] = useState(false)
  const [isIOS, setIsIOS] = useState(false)

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
    setIsStandalone(standalone || installedNow)
    setIsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream)
    const onChange = () => { setTick((n) => n + 1); if (installedNow) setIsStandalone(true) }
    listeners.add(onChange)
    return () => { listeners.delete(onChange) }
  }, [])

  // Shows the browser's real install dialog. Only works when canInstall is
  // true (a beforeinstallprompt event is in hand); returns null otherwise so
  // the caller knows to fall back to instructions instead. The captured
  // event can only be used once, so it's cleared either way after this.
  const promptInstall = useCallback(async () => {
    const ev = savedPrompt
    if (!ev) return null
    savedPrompt = null
    ev.prompt()
    const { outcome } = await ev.userChoice
    tell()
    return outcome
  }, [])

  return { canInstall: !!savedPrompt, isStandalone, isIOS, promptInstall }
}
