import { useEffect, useRef, useState } from 'react'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import InstallSteps from './InstallSteps'
import Icon from './Icon'
import { useT } from '../utils/lang'
import { markFirstInstallSeen } from '../utils/firstInstall'

// Dec 5 (Jade, after the GSUS meetup): new accounts get a quick "put VWB on
// your home screen" step while setting up, instead of having to find it later
// on My Corner. Shown once per device, only in a new account's first 14 days,
// and never when VWB is already opened from the home screen. "Maybe later"
// skips it; the menu and My Corner still have "Put the app on my home screen."

export default function FirstInstall({ onDone }) {
  const t = useT()
  const { canInstall, isIOS, promptInstall } = useInstallPrompt()
  const [note, setNote] = useState('')
  const headRef = useRef(null)
  useEffect(() => { headRef.current?.focus() }, [])

  function finish() {
    markFirstInstallSeen()
    onDone()
  }

  async function installNow() {
    const outcome = await promptInstall()
    if (outcome === 'accepted') finish()
    else setNote('No problem. You can follow the steps below, or tap Maybe later.')
  }

  return (
    <div className="login-page">
      <div className="login-card fv1-card">
        <div className="login-form">
          <h1 className="fv1-h" tabIndex={-1} ref={headRef}>{t('Keep VWB one tap away')}</h1>
          <p className="fv1-text">{t('Put Village Without Borders on your home screen. It opens like any other app, and you can get alerts when a neighbor needs you.')}</p>
          {canInstall && (
            <button type="button" className="btn btn-primary btn-full install-now" onClick={installNow}>
              <span aria-hidden="true"><Icon name="phone-add" /></span> {t('Add to my home screen')}
            </button>
          )}
          {note && <p className="form-success" role="status">{t(note)}</p>}
          {canInstall && <p className="fv1-note install-or">{t('Or do it yourself:')}</p>}
          <InstallSteps isIOS={isIOS} />
          <button type="button" className={'btn btn-full fv1-gap ' + (canInstall ? 'btn-outline' : 'btn-primary')} onClick={finish}>
            {t(canInstall ? 'Maybe later' : 'Done')}
          </button>
          {!canInstall && (
            <button type="button" className="link-button fv1-link fv1-gap" style={{ display: 'block', margin: '0.625rem auto 0' }} onClick={finish}>{t('Maybe later')}</button>
          )}
          <p className="fv1-note">{t('You can always find this again in the Menu: "Put the app on my home screen."')}</p>
        </div>
      </div>
    </div>
  )
}
