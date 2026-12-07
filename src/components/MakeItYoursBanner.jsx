import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabaseClient'
import { offerMakeItYours } from '../utils/startPath'
import { useT } from '../utils/lang'

// Dec 7 (Jade): with one sign-up, avatar, skills and cottage are no longer a
// required setup. This card offers them on the home page until the person
// does it or says Not now (saved on the account, so it doesn't follow them
// to every phone). Settings keeps "Set up your avatar and cottage" for later.
export default function MakeItYoursBanner() {
  const t = useT()
  const navigate = useNavigate()
  const { user, profile, refreshProfile } = useAuth()
  const [hidden, setHidden] = useState(false)
  if (hidden || !offerMakeItYours(user, profile)) return null

  async function notNow() {
    setHidden(true)
    const { error } = await supabase.rpc('set_my_setup_done')
    if (error) { console.error('[MakeItYoursBanner] not now', error); return }
    if (refreshProfile) refreshProfile()
  }

  return (
    <div className="push-banner">
      <div className="push-banner-content">
        <span className="push-banner-icon" aria-hidden="true"><Icon name="cottage" size={28} /></span>
        <div className="push-banner-text">
          <strong>{t('Make it yours')}</strong>
          <p>{t('Make your avatar, pick what you can share, and name your cottage. Every step can be skipped.')}</p>
        </div>
      </div>
      <div className="push-banner-actions">
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/setup')}>{t('Start')}</button>
        <button className="push-banner-dismiss" onClick={notNow}>{t('Not now')}</button>
      </div>
    </div>
  )
}
