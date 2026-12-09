import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase, keepSignedIn, setKeepSignedIn } from '../supabaseClient'
import { peekReturnTo } from '../utils/returnTo'
import Turnstile, { TURNSTILE_SITE_KEY } from '../components/Turnstile'
import { useT } from '../utils/lang'
import LangSwitch from '../components/LangSwitch'

// Shown when a banned account tries to log in, or gets signed out by the
// ban check in AuthContext.
const CAPTCHA_MESSAGE = 'Please finish the quick "are you a person?" check, then try again.'

// Supabase says "captcha verification process failed" when the human
// check token is missing, used up, or expired.
function isCaptchaError(error) {
  return /captcha/i.test(error?.message || '')
}

const BANNED_MESSAGE = 'This account has been removed for breaking the community guidelines. To appeal, email info@villagewithoutborders.org.'

export default function Login() {
  const t = useT()
  const [searchParams] = useSearchParams()
  // /welcome links here with ?mode=signup so "Get Started" drops people
  // straight into account creation instead of the sign-in form.
  const [mode, setMode] = useState(searchParams.get('mode') === 'signup' ? 'signup' : 'signin')



  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Dec 7 (Jade): one sign-up for everyone. No Quick start / Full setup choice and no
  // Hope Ambassador step here: everyone gets the full app (Simple view is a yes/no
  // question once inside), and applying to be an Ambassador happens in the app.
  // Accounts are for adults (see Terms). We ask for a confirmation, never a
  // birthdate, so nothing about age is stored.
  const [isAdult, setIsAdult] = useState(false)

  // Human check (Turnstile). A token works once, so bump captchaKey after
  // every try to get a fresh one.
  const [captcha, setCaptcha] = useState('')
  // After sign up: a "Check your email" screen with Resend, instead of a line on the sign-in form.
  // Dec 5: the same screen also opens from Sign in, when the email isn't confirmed
  // yet or someone taps "Didn't get your email?", so a lost link is never a dead end.
  const [sentTo, setSentTo] = useState('')
  const [sentFrom, setSentFrom] = useState('signup') // 'signup' | 'signin' (not confirmed) | 'lost' (asked for a new link)
  const [resendNote, setResendNote] = useState('')
  const [resendWait, setResendWait] = useState(0)
  const [captchaKey, setCaptchaKey] = useState(0)
  const needCaptcha = !!TURNSTILE_SITE_KEY && !captcha
  // A token from another screen can be stale or used up. Start fresh
  // whenever the screen changes, so Safari gets a clean check.
  useEffect(() => { setCaptcha(''); setCaptchaKey((k) => k + 1) }, [mode, sentTo])
  // Say why the button is grey instead of leaving people stuck.
  const captchaHint = needCaptcha ? <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0 0 0.75rem' }}>{t('Finish the "are you a person?" check above. On iPhone it can take a few seconds or ask you to tap a box.')}</p> : null

  // 60-second wait between resends, so nobody hits the email limit by tapping twice.
  useEffect(() => {
    if (resendWait <= 0) return
    const id = setTimeout(() => setResendWait((w) => w - 1), 1000)
    return () => clearTimeout(id)
  }, [resendWait])

  // If the ban check just signed this account out, explain why once.
  const [error, setError] = useState(() => {
    try {
      if (localStorage.getItem('vwb_banned_notice')) { localStorage.removeItem('vwb_banned_notice'); return BANNED_MESSAGE }
    } catch { /* private mode */ }
    return ''
  })
  const [message, setMessage] = useState('')
  const [resending, setResending] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  // Dec 7: an expired or used email link lands here (see utils/linkTrouble.js).
  const linkTrouble = searchParams.get('link')
  const [showForgot, setShowForgot] = useState(linkTrouble === 'reset')
  const [resetSent, setResetSent] = useState(false)

  const { signIn, signUp } = useAuth()
  const [keepMe, setKeepMe] = useState(keepSignedIn)
  const [signupZipCode, setSignupZipCode] = useState('')
  const navigate = useNavigate()

  function passwordStrength(pw) {
    if (!pw) return { label: '', cls: '' }
    let score = 0
    if (pw.length >= 6) score++
    if (pw.length >= 10) score++
    if (/[A-Z]/.test(pw)) score++
    if (/[0-9]/.test(pw)) score++
    if (/[^A-Za-z0-9]/.test(pw)) score++
    if (score <= 2) return { label: t('Weak'), cls: 'strength-weak' }
    if (score <= 3) return { label: t('Fair'), cls: 'strength-fair' }
    return { label: t('Strong'), cls: 'strength-strong' }
  }


  async function handleSignIn(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    setKeepSignedIn(keepMe)
    const { error } = await signIn(email, password, captcha)
    setCaptchaKey((k) => k + 1)
    if (error) {
      if (isCaptchaError(error)) { setError(CAPTCHA_MESSAGE); setSubmitting(false); return }
      if (error.code === 'user_banned' || /banned/i.test(error.message || '')) {
        setError(BANNED_MESSAGE)
        setSubmitting(false)
        return
      }
      if (error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message || '')) {
        openCheckEmail(email.trim(), 'signin')
        setSubmitting(false)
        return
      }
      setError(error.message)
      setShowForgot(true)
    } else {
      navigate(peekReturnTo() || '/')
    }
    setSubmitting(false)
  }

  async function handleForgotPassword() {
    if (!email.trim()) { setError('Enter your email first, then tap Forgot password.'); return }
    if (needCaptcha) { setError(CAPTCHA_MESSAGE); return }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/reset-password',
      captchaToken: captcha || undefined,
    })
    setCaptchaKey((k) => k + 1)
    if (error) { setError(isCaptchaError(error) ? CAPTCHA_MESSAGE : error.message); return }
    setResetSent(true)
    setError('')
  }

  function handleNext(e) {
    e.preventDefault()
    setError('')
    if (!displayName.trim()) { setError('Please enter your name.'); return }
    if (!email.trim()) { setError('Please enter your email.'); return }
    if (signupZipCode.replace(/[^0-9]/g, '').length !== 5) { setError('Please enter your 5-digit zip code. We use it to find your village.'); return }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return }
    if (!isAdult) { setError('Please confirm you are 18 or older to make an account.'); return }
    handleSignUp()
  }

  async function handleSignUp() {
    setError('')
    setSubmitting(true)
    const { error } = await signUp(email, password, displayName.trim(), false, captcha, { zip_code: signupZipCode.replace(/[^0-9]/g, '').slice(0, 5) })
    setCaptchaKey((k) => k + 1)
    if (error) {
      // A banned email or a throwaway email service is refused by the
      // database, which Supabase reports as "Database error saving new user".
      setError(isCaptchaError(error) ? CAPTCHA_MESSAGE
        : /database error/i.test(error.message || '') ? "We couldn't create an account with this email. Please use your regular email, not a temporary one. If you think this is a mistake, email info@villagewithoutborders.org."
        : error.message)
      setSubmitting(false)
      return
    }
    openCheckEmail(email.trim(), 'signup')
    setMode('signin')
    setSubmitting(false)
  }


  const strength = passwordStrength(password)

  function openCheckEmail(to, from) {
    setSentTo(to); setSentFrom(from); setResendNote(''); setError('')
    // Right after sign up the first email just went out, so wait a minute before resending.
    setResendWait(from === 'signup' ? 60 : 0)
  }

  function lostLink() {
    if (!email.trim()) { setError('Type your email above first, then tap "Didn\'t get your email?"'); return }
    openCheckEmail(email.trim(), 'lost')
  }

  // The answer never says whether an account exists, so this can't be used to
  // check who is on VWB. The human check token is sent too: Supabase asks for it.
  async function resendConfirm() {
    if (resendWait > 0) return
    if (needCaptcha) { setResendNote(''); setError(CAPTCHA_MESSAGE); return }
    setResending(true); setResendNote(''); setError('')
    const { error: rErr } = await supabase.auth.resend({ type: 'signup', email: sentTo, options: { captchaToken: captcha || undefined, emailRedirectTo: window.location.origin } })
    setResending(false)
    setCaptchaKey((k) => k + 1)
    if (rErr) {
      if (isCaptchaError(rErr)) { setError(CAPTCHA_MESSAGE); return }
      if (rErr.status === 429 || /rate limit|too many|seconds/i.test(rErr.message || '')) { setError('Too many tries for now. Wait a few minutes, then try again.'); setResendWait(60); return }
      console.error('Failed to resend confirmation email:', rErr)
      setError("We couldn't send it just now. Wait a minute and try again. Still stuck? Email info@villagewithoutborders.org.")
      return
    }
    setResendNote('If that email has an account waiting, we sent a new link. It can take a few minutes.')
    setResendWait(60)
  }

  // ---- Check your email (after sign up, or a lost link from Sign in) ----
  if (sentTo) {
    const fromSignin = sentFrom !== 'signup'
    return (
      <main className="login-page">
        <div className="login-card">
          <div className="login-header">
            <h1>{t('Check your email')}</h1>
            <p className="login-subtitle">{t(sentFrom === 'signin' ? 'Your email is not confirmed yet' : sentFrom === 'lost' ? 'Get a new link' : 'One last step')}</p>
          </div>
          <div className="login-form check-email">
            {fromSignin
              ? <p>{t(sentFrom === 'lost' ? 'We can send a new confirm link to' : 'Before you can sign in, tap the link we emailed to')} <b>{sentTo}</b>. {t(sentFrom === 'lost' ? 'Tap it to finish making your account, then come back and sign in.' : 'Lost it? Send a new one below.')}</p>
              : <p>{t('We sent a link to')} <b>{sentTo}</b>. {t('Tap it to finish making your account, then come back and sign in.')}</p>}
            <p>{t("Can't find it? Look in Spam, Junk, or Promotions. It comes from Village Without Borders.")}</p>
            {resendNote && <p className="form-success" role="status">{t(resendNote)}</p>}
            {error && <p className="form-error" role="alert">{t(error)}</p>}
            <Turnstile onToken={setCaptcha} resetKey={captchaKey} />{captchaHint}
            <button type="button" className={'btn btn-full ' + (fromSignin ? 'btn-primary' : 'btn-outline')} onClick={resendConfirm} disabled={resending || resendWait > 0 || needCaptcha} aria-describedby={resendWait > 0 ? 'resend-wait' : undefined}>
              {t(resending ? 'Sending...' : fromSignin ? 'Send me a new link' : 'Send it again')}
            </button>
            {resendWait > 0 && <p id="resend-wait" className="check-email-wait" aria-live="off">{t('You can send another in {n} seconds.', { n: resendWait })}</p>}
            <button type="button" className={'btn btn-full ' + (fromSignin ? 'btn-outline' : 'btn-primary')} onClick={() => { setSentTo(''); setResendNote(''); setError('') }}>{t('I tapped the link. Sign in')}</button>
            <button type="button" className="link-button check-email-fix" onClick={() => { setSentTo(''); setResendNote(''); setError(''); setMode(fromSignin ? 'signin' : 'signup') }}>
              {t('Wrong email? Fix it')}
            </button>
          </div>
        </div>
      </main>
    )
  }

  // ---- Sign In ----
  if (mode === 'signin') {
    return (
      <main className="login-page">
        <div className="login-card">
          <div className="login-header">
            <div className="login-lang"><LangSwitch /></div>
            <h1>Village Without Borders</h1>
            <p className="login-subtitle">{t('Neighbors helping neighbors')}</p>
          </div>
          <form onSubmit={handleSignIn} className="login-form">
            {linkTrouble === 'expired' && (
              <div className="link-trouble" role="status">
                <b>{t('That email link has expired, or it was already used.')}</b>
                <p>{t('If you tapped it before, your account is ready. Just sign in below.')}</p>
                <p>{t('If not, type your email below and tap "Didn\'t get your email?" for a new link.')}</p>
              </div>
            )}
            {linkTrouble === 'reset' && (
              <div className="link-trouble" role="status">
                <b>{t('That password reset link has expired, or it was already used.')}</b>
                <p>{t('Type your email below, then tap "Forgot password?" to get a new one.')}</p>
              </div>
            )}
            <h2>{t('Sign in')}</h2>
            <div className="form-field">
              <label htmlFor="email">{t('Email')}</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
            </div>
            <div className="form-field">
              <label htmlFor="password">{t('Password')}</label>
              <div className="password-input-wrap"><input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={t(showPassword ? 'Hide password' : 'Show password')}>{t(showPassword ? 'Hide' : 'Show')}</button></div>
            </div>
            {/* Nov 3: shared or library computers. Unchecked = signed out when the browser closes. */}
            <label className="checkbox-field">
              <input type="checkbox" checked={keepMe} onChange={(e) => setKeepMe(e.target.checked)} />
              <span>{t('Keep me signed in on this device')}<small className="field-hint" style={{ display: 'block' }}>{t('Uncheck this on a shared or library computer.')}</small></span>
            </label>
            {error && <p className="form-error" role="alert">{t(error)}</p>}
            {message && <p className="form-success" role="status">{t(message)}</p>}
            {resetSent && <p className="form-success" role="status">{t('Password reset email sent. Check your inbox.')}</p>}
            {/* Oct 27: always there, not only after a wrong password. */}
            {!resetSent && (
              <button type="button" className="link-button" onClick={handleForgotPassword} style={{ fontSize: showForgot ? '1rem' : '0.95rem', fontWeight: showForgot ? 700 : 400 }}>
                {t('Forgot password?')}
              </button>
            )}
            {/* Dec 5: a lost confirm email is never a dead end. */}
            <button type="button" className="link-button" onClick={lostLink} style={{ fontSize: '0.95rem', minHeight: '44px' }}>
              {t("Didn't get your email?")}
            </button>
            <Turnstile onToken={setCaptcha} resetKey={captchaKey} />{captchaHint}
            <button type="submit" className="btn btn-primary btn-full" disabled={submitting || needCaptcha}>
              {t(submitting ? 'Signing in...' : 'Sign in')}
            </button>
            <p className="login-toggle">
              {t("Don't have an account?")}{' '}
              <button type="button" className="link-button" onClick={() => { setMode('signup'); setError(''); setMessage('') }}>
                {t('Sign up')}
              </button>
            </p>
            <p className="login-toggle">
              <button type="button" className="link-button" onClick={() => navigate('/welcome')} style={{ minHeight: '44px' }}>
                {t('New here? See what this app is for')}
              </button>
            </p>
          </form>
        </div>
      </main>
    )
  }

  // ---- Sign Up ----
  return (
      <main className="login-page">
        <div className="login-card">
          <div className="login-header">
            <div className="login-lang"><LangSwitch /></div>
            <h1>Village Without Borders</h1>
            <p className="login-subtitle">{t('Neighbors helping neighbors')}</p>
          </div>
          <form onSubmit={handleNext} className="login-form">
            <h2>{t('Create your account')}</h2>
            <div className="form-field">
              <label htmlFor="displayName">{t('Your name or nickname')}</label>
              <input id="displayName" type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder={t('What should we call you?')} autoComplete="name" />
            </div>
            <div className="form-field">
              {/* Nov 3 (barriers review): not everyone has a home address. Any zip they spend time in works. */}
              <label htmlFor="signupZip">{t('Zip code where you spend most of your time')}</label>
              <input id="signupZip" type="text" inputMode="numeric" autoComplete="postal-code" maxLength={10} value={signupZipCode} onChange={(e) => setSignupZipCode(e.target.value)} placeholder={t('Like 30736')} required aria-describedby="signupZipHelp" />
              <small id="signupZipHelp" className="field-hint">{t("It finds villages near you. You don't need a home address. Only you and VWB admins can see it.")}</small>
            </div>
            <div className="form-field">
              <label htmlFor="signupEmail">{t('Email')}</label>
              <input id="signupEmail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
            </div>
            <div className="form-field">
              <label htmlFor="signupPassword">{t('Password')}</label>
              <div className="password-input-wrap">
                <input id="signupPassword" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('At least 6 characters')} autoComplete="new-password" minLength={6} required />
                <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={t(showPassword ? 'Hide password' : 'Show password')}>
                  {t(showPassword ? 'Hide' : 'Show')}
                </button>
              </div>
              {password && (
                <div className="password-strength">
                  <div className={`strength-bar ${strength.cls}`} />
                  <span className="strength-label">{strength.label}</span>
                </div>
              )}
            </div>
            <label className="checkbox-field">
              <input type="checkbox" checked={isAdult} onChange={(e) => setIsAdult(e.target.checked)} />
              <span>{t('I am 18 or older. Accounts are for adults.')}</span>
            </label>
            <p style={{ fontSize: '0.875rem', margin: '-0.5rem 0 1rem', color: 'var(--text-secondary)' }}>
              {t("Under 18? You don't need an account to look around.")} <a href="/resources">{t('Find local resources')}</a> {t('or')} <a href="/calendar/embed">{t('see the community calendar')}</a>.
            </p>
            {error && <p className="form-error" role="alert">{t(error)}</p>}
            <Turnstile resetKey={captchaKey} onToken={setCaptcha} />
            {captchaHint}
            {(() => {
              // Say what is still missing, so nobody is stuck at a grey button.
              const missing = [
                !displayName.trim() && t('your name'),
                signupZipCode.replace(/[^0-9]/g, '').length !== 5 && t('your 5-digit zip code'),
                !email.trim() && t('your email'),
                password.length < 6 && t('a password of 6 or more letters or numbers'),
                !isAdult && t('the 18 or older box'),
                needCaptcha && t('the person check'),
              ].filter(Boolean)
              return missing.length > 0 && (displayName || email || password) ? (
                <p className="signup-missing" role="status">{t('Still needed:')} {missing.join(', ')}.</p>
              ) : null
            })()}
            <button type="submit" className="btn btn-primary btn-full" disabled={submitting || needCaptcha}>
              {t(submitting ? 'Creating account...' : 'Create account')}
            </button>
            <p className="login-toggle">
              {t('Already have an account?')}{' '}
              <button type="button" className="link-button" onClick={() => { setMode('signin'); setError('') }}>
                {t('Sign in')}
              </button>
            </p>
            <p className="login-toggle">
              <button type="button" className="link-button" onClick={() => navigate('/welcome')} style={{ minHeight: '44px' }}>
                {t('What is this app?')}
              </button>
            </p>
          </form>
        </div>
      </main>
    )
}
