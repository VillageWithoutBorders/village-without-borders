import { useT } from '../utils/lang'

// The "put VWB on your home screen" steps for this device: iPhone, Android, or
// a computer. Shared by the menu's install panel (AppMenu) and the first-run
// install screen (FirstInstall), so both always say the same thing.
function deviceKind(isIOS) {
  if (isIOS) return 'ios'
  if (/Android/i.test(navigator.userAgent)) return 'android'
  return window.matchMedia && window.matchMedia('(pointer: fine)').matches ? 'computer' : 'android'
}

// Dec 8 (Jade, on Brave): the menu isn't always three dots at the top right.
// Brave and Samsung Internet put it at the bottom of the screen.
function androidBrowser() {
  if (typeof navigator !== 'undefined' && navigator.brave) return 'brave'
  if (/EdgA\//i.test(navigator.userAgent)) return 'edge'
  if (/SamsungBrowser/i.test(navigator.userAgent)) return 'samsung'
  if (/Firefox/i.test(navigator.userAgent)) return 'firefox'
  return 'chrome'
}

// firstRun: the sign-up screen. Leaves out the "remove the old shortcut" note
// (a brand-new person has no shortcut yet) and the press-and-hold tip.
export default function InstallSteps({ isIOS, firstRun = false }) {
  const t = useT()
  const kind = deviceKind(isIOS)
  const browser = kind === 'android' ? androidBrowser() : null
  return <>
    <ol className="install-steps">
      {kind === 'ios' ? <>
        <li>{t('Open this page in Safari.')}</li>
        <li>{t('Tap the Share button. It is a square with an arrow pointing up.')}</li>
        <li>{t('Tap "Add to Home Screen," then tap "Add."')}</li>
        <li>{t('Open VWB from your home screen and sign in one more time. iPhones keep the home screen app separate from Safari.')}</li>
      </> : kind === 'computer' ? <>
        <li>{t('Look at the right end of the address bar for the install button. It looks like a screen with an arrow.')}</li>
        <li>{t('Or open the browser menu and choose "Install."')}</li>
      </> : <>
        {browser === 'samsung' ? <>
          <li>{t('Tap the menu. It is the three lines at the bottom right.')}</li>
          <li>{t('Tap "Add page to," then "Home screen."')}</li>
          <li>{t('Tap "Add."')}</li>
        </> : (browser === 'brave' || browser === 'edge') ? <>
          {/* Dec 8 (Jade tested): Brave and Edge on Android can't really install web
              apps. Even "Install" only makes a shortcut with the browser's logo on it.
              Chrome and Samsung Internet make a real app. */}
          <li>{t('For the full app, open app.villagewithoutborders.org in Chrome or Samsung Internet and add it from there. This browser can only make a shortcut.')}</li>
          <li>{t('Or keep using a shortcut: open the menu (three dots), tap "Install and create shortcut" or "Add to phone," then "Add." It has the browser logo on it and opens in this browser.')}</li>
        </> : <>
          <li>{t('Tap the menu. It is the three dots at the top right.')}</li>
          <li>{t('Tap "Install app" or "Add to Home screen."')}</li>
          <li>{t('If it asks, pick "Install," not "Create shortcut." A shortcut has a little browser logo on it and opens in the browser.')}</li>
          <li>{t('Tap "Install" or "Add" one more time.')}</li>
        </>}
      </>}
    </ol>
    {kind === 'android' && !firstRun && (
      <p className="install-note">{t('Is there a little browser logo on your VWB icon? That icon is only a shortcut. Press and hold it, remove it, then follow the steps above.')}</p>
    )}
    {kind !== 'ios' && !firstRun && (
      <p className="install-tip">{kind === 'computer'
        ? t('Once it is installed, right-click the VWB icon for quick choices: Find help, Ask for help, QR code, and My village.')
        : t('Once it is installed, press and hold the VWB icon for quick choices: Find help, Ask for help, QR code, and My village.')}</p>
    )}
    {(browser === 'brave' || browser === 'edge') && (
      // Android opens this link straight in Chrome. If Chrome isn't on the phone,
      // the fallback reloads VWB here, so nothing breaks.
      <a className="btn btn-outline btn-full install-open-chrome"
        href={'intent://' + window.location.host + '/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(window.location.origin) + ';end'}>
        {t('Open VWB in Chrome')}
      </a>
    )}
  </>
}
