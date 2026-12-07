import { useT } from '../utils/lang'

// The "put VWB on your home screen" steps for this device: iPhone, Android, or
// a computer. Shared by the menu's install panel (AppMenu) and the first-run
// install screen (FirstInstall), so both always say the same thing.
function deviceKind(isIOS) {
  if (isIOS) return 'ios'
  if (/Android/i.test(navigator.userAgent)) return 'android'
  return window.matchMedia && window.matchMedia('(pointer: fine)').matches ? 'computer' : 'android'
}

export default function InstallSteps({ isIOS }) {
  const t = useT()
  const kind = deviceKind(isIOS)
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
        <li>{t('Tap the menu. It is the three dots at the top right.')}</li>
        <li>{t('Tap "Install app." If you only see "Add to Home screen," tap that and pick "Install."')}</li>
        <li>{t('Tap "Install" one more time.')}</li>
      </>}
    </ol>
    {kind === 'android' && (
      <p className="install-note">{t('Is there a little browser logo on your VWB icon? That icon is only a shortcut. Press and hold it, remove it, then follow the steps above.')}</p>
    )}
    {kind !== 'ios' && (
      <p className="install-tip">{kind === 'computer'
        ? t('Once it is installed, right-click the VWB icon for quick choices: Find help, Ask for help, QR code, and My village.')
        : t('Once it is installed, press and hold the VWB icon for quick choices: Find help, Ask for help, QR code, and My village.')}</p>
    )}
  </>
}
