import { useEffect, useRef, useState } from 'react'
import { supabase } from '../supabaseClient'
import GroupedSkillChips from './GroupedSkillChips'
import HelpMeStart from './HelpMeStart'
import Icon from './Icon'
import { dropUnfilled } from '../data/starters'
import { useT } from '../utils/lang'

// Dec 7 (Jade): the Hope Ambassador application was one long page (every skill,
// a 7-day morning/afternoon grid, two text boxes and a notification setting), and
// people found it overwhelming. Now it is 3 short steps, one question each:
//   1. What can you help with?   2. How far and when?   3. Who can vouch for you?
// The full availability grid and the Village Square alert setting are still in
// Profile and Settings for later. Sign up no longer asks about this at all.

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const WEEK = DAYS.slice(0, 5)

// Plain time choices, saved in the same format AvailabilityPicker uses, so the
// full grid in Profile shows them and can fine-tune them later.
const TIMES = [
  { key: 'wk-am', label: 'Weekday mornings', slots: WEEK.map((d) => d + '-AM') },
  { key: 'wk-pm', label: 'Weekday afternoons and evenings', slots: WEEK.map((d) => d + '-PM') },
  { key: 'we', label: 'Weekends', slots: ['Sat-AM', 'Sat-PM', 'Sun-AM', 'Sun-PM'] },
  { key: 'flex', label: 'Whenever I can', special: 'Flexible' },
]
const DISTANCES = [5, 15, 30]

function readTimes(str) {
  try {
    const v = JSON.parse(str || '')
    const slots = v?.slots || {}
    const specials = v?.specials || []
    return TIMES.filter((c) => c.special ? specials.includes(c.special) : c.slots.every((s) => slots[s])).map((c) => c.key)
  } catch { return [] }
}

function writeTimes(keys) {
  const slots = {}
  const specials = []
  TIMES.filter((c) => keys.includes(c.key)).forEach((c) => {
    if (c.special) specials.push(c.special)
    else c.slots.forEach((s) => { slots[s] = true })
  })
  return JSON.stringify({ slots, specials })
}

function nearestDistance(mi) {
  const n = Number(mi) || 15
  return DISTANCES.reduce((best, d) => Math.abs(d - n) < Math.abs(best - n) ? d : best, 15)
}

export default function AmbassadorApply({ user, profile, skillOptions, onSent, onCancel }) {
  const t = useT()
  const [step, setStep] = useState(1)
  const [skills, setSkills] = useState(() => Array.isArray(profile?.skills) ? profile.skills : [])
  const [distance, setDistance] = useState(() => nearestDistance(profile?.radius_miles))
  const [times, setTimes] = useState(() => readTimes(profile?.availability))
  const [howKnown, setHowKnown] = useState('')
  const [about, setAbout] = useState(() => profile?.interests || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const headRef = useRef(null)
  const howRef = useRef(null)

  // Each new step: bring the form into view and move focus to its question, so
  // screen readers say it (it sits low on the Profile page).
  useEffect(() => {
    const el = headRef.current
    if (!el) return
    el.focus({ preventScroll: true })
    el.closest('.amb-apply')?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [step])

  function toggle(list, setList, v) {
    setList((prev) => prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v])
  }

  function next() {
    setError('')
    if (step === 1 && skills.length === 0) { setError('Pick at least one thing you can help with.'); return }
    if (step === 2 && times.length === 0) { setError('Pick at least one time. "Whenever I can" works too.'); return }
    setStep(step + 1)
  }

  async function send() {
    const how = dropUnfilled(howKnown).trim() // starter lines nobody filled in are left out
    if (!how) { setError('Tell us how you know this community, or who can vouch for you.'); return }
    setSaving(true); setError('')
    // Details about you save right away. The Ambassador badge does not: an
    // admin hands it out when they approve the application, and the database
    // makes sure nobody can skip that step.
    const { error: updateError } = await supabase.from('helper_profiles').update({
      skills, availability: writeTimes(times), radius_miles: distance,
      interests: about.trim(), is_available: true,
    }).eq('user_id', user.id)
    if (updateError) { console.error('[AmbassadorApply] profile', updateError); setError('Something went wrong. Try again.'); setSaving(false); return }
    const { data: waiting, error: waitingError } = await supabase.from('ambassador_applications').select('id, status, created_at').eq('user_id', user.id).eq('status', 'pending').limit(1).maybeSingle()
    if (waitingError) console.error('[AmbassadorApply] existing', waitingError)
    let app = waiting
    if (!waiting) {
      const { data, error: appError } = await supabase.from('ambassador_applications').insert({ user_id: user.id, how_known: how }).select('id, status, created_at').single()
      if (appError) { console.error('[AmbassadorApply] apply', appError); setError('Something went wrong sending your application. Try again.'); setSaving(false); return }
      app = data
    }
    setSaving(false)
    onSent(app)
  }

  const heads = ['What can you help with?', 'How far, and when?', 'Who can vouch for you?']

  return (
    <div className="amb-signup-form amb-apply" aria-labelledby="amb-apply-h">
      <p className="amb-apply-kicker">{t('Hope Ambassador application')}</p>
      <div className="step-indicator">
        <span className="step-text">{t('Step {n} of {total}', { n: step, total: 3 })}</span>
        <div className="step-bar"><div className="step-fill" style={{ width: (step / 3) * 100 + '%' }} /></div>
      </div>
      <h2 id="amb-apply-h" className="amb-signup-title" tabIndex={-1} ref={headRef}>{t(heads[step - 1])}</h2>

      {step === 1 && <>
        <p className="amb-signup-desc">{t('Pick a few. You can change these any time in your Profile.')}</p>
        <GroupedSkillChips selected={skills} skills={skillOptions} renderChip={(skill) => (
          <button key={skill} type="button" aria-pressed={skills.includes(skill)} className={`skill-chip ${skills.includes(skill) ? 'active' : ''}`} onClick={() => toggle(skills, setSkills, skill)}>
            {t(skill)}
          </button>
        )} />
      </>}

      {step === 2 && <>
        <fieldset className="amb-apply-set">
          <legend>{t('How far can you go to help?')}</legend>
          <div className="amb-apply-choices">
            {DISTANCES.map((d) => (
              <button key={d} type="button" aria-pressed={distance === d} className={'amb-apply-choice' + (distance === d ? ' on' : '')} onClick={() => setDistance(d)}>
                {t('{n} miles', { n: d })}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="amb-apply-set">
          <legend>{t('When are you usually free? Pick any.')}</legend>
          <div className="amb-apply-choices amb-apply-choices-col">
            {TIMES.map((c) => (
              <button key={c.key} type="button" aria-pressed={times.includes(c.key)} className={'amb-apply-choice' + (times.includes(c.key) ? ' on' : '')} onClick={() => toggle(times, setTimes, c.key)}>
                {t(c.label)}
              </button>
            ))}
          </div>
        </fieldset>
      </>}

      {step === 3 && <>
        <p className="amb-signup-desc">{t('An admin reads every application, so VWB stays a place people can trust. A neighbor, a group, an event, or a name an admin can reach out to all work.')}</p>
        <div className="form-field">
          <label htmlFor="ambHowKnown">{t('How do you know this community, or who can vouch for you?')}</label>
          <HelpMeStart kind="ambassador" text={howKnown} setText={setHowKnown} boxRef={howRef} />
          <textarea id="ambHowKnown" ref={howRef} value={howKnown} onChange={(e) => setHowKnown(e.target.value)} rows={5} />
        </div>
        <div className="form-field">
          <label htmlFor="ambAbout">{t('Anything else? (you can skip this)')}</label>
          <textarea id="ambAbout" value={about} onChange={(e) => setAbout(e.target.value)} placeholder={t('Your experience, or why you want to help')} rows={2} />
        </div>
      </>}

      {error && <p className="form-error" role="alert">{t(error)}</p>}

      <div className="form-row amb-apply-nav">
        <button type="button" className="btn btn-outline" disabled={saving} onClick={() => { setError(''); if (step === 1) onCancel(); else setStep(step - 1) }}>
          {t(step === 1 ? 'Cancel' : 'Back')}
        </button>
        {step < 3
          ? <button type="button" className="btn btn-primary" onClick={next} style={{ flex: 1 }}>{t('Next')}</button>
          : <button type="button" className="btn btn-primary" onClick={send} disabled={saving} style={{ flex: 1 }}>
              <span aria-hidden="true"><Icon name="leaf" /></span> {t(saving ? 'Sending...' : 'Send application')}
            </button>}
      </div>
    </div>
  )
}
