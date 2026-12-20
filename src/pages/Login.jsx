import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as backend from '../services/backend'
import { firebaseEnabled } from '../services/firebase'
import { useApp } from '../store.jsx'
import { useLang } from '../i18n.jsx'
import { Button, Card, LinkButton } from '../components/ui.jsx'

// Firebase codes → human-friendly copy (Hinglish-friendly, no raw codes).
const FRIENDLY_AUTH_ERRORS = {
  'auth/operation-not-supported-in-this-environment':
    'Google sign-in is window me available nahi hai — site ko normal browser tab me khol kar try karein, ya email se sign in karein.',
  'auth/operation-not-allowed':
    'Google sign-in Firebase Authentication me enabled nahi hai — admin ko Firebase Console me Google provider enable karna hoga.',
  'auth/popup-blocked': 'Sign-in dobara try karein — na chale toh email se sign in karlein.',
  'auth/popup-closed-by-user': 'Google sign-in cancel ho gaya. Dobara try karein.',
  'auth/cancelled-popup-request': 'Google sign-in cancel ho gaya. Dobara try karein.',
  'auth/network-request-failed': 'Network problem — internet check karke dobara try karein.',
  'auth/invalid-credential': 'Galat email ya password.',
  'auth/user-not-found': 'Is email ka account nahi mila — pehle sign up karein.',
  'auth/wrong-password': 'Galat password.',
  'auth/email-already-in-use': 'Is email ka account pehle se hai — sign in karein.',
  'auth/too-many-requests': 'Bahut zyada attempts — thodi der baad try karein.',
}

// Shown when the app itself runs inside an embedded frame (e.g. a site preview)
// where Google OAuth cannot navigate — explain instead of failing mid-flow.
const FRAMED_ERROR =
  'Google sign-in embedded preview/frame ke andar block hota hai — site ko normal browser tab me kholen, ya neeche email se sign in karein.'

function friendlyError(err, fallback) {
  const code = err?.code || ''
  if (code === 'auth/unauthorized-domain') {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : ''
    return hostname
      ? `Google sign-in is blocked for "${hostname}". Firebase Console me Authentication → Settings → Authorized domains me sirf ye hostname add karein (https:// ya path nahi), phir retry karein.`
      : 'Google sign-in ke liye current hostname Firebase Console → Authentication → Settings → Authorized domains me add karein.'
  }
  if (FRIENDLY_AUTH_ERRORS[code]) return FRIENDLY_AUTH_ERRORS[code]
  const raw = (err?.message || fallback).replace('Firebase: ', '').replace(/\s*\(auth\/[a-z-]+\)\.?/g, '').trim()
  return raw || fallback
}

export default function Login() {
  const { t } = useLang()
  const { user, booted, state, updateProfile } = useApp()
  const nav = useNavigate()
  const [isSignup, setIsSignup] = useState(false)
  const [navigateAfterAuth, setNavigateAfterAuth] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [roleChoice, setRoleChoice] = useState('student')
  const [roleTouched, setRoleTouched] = useState(false)
  const [googleConsent, setGoogleConsent] = useState(false)
  const [redirectStatus, setRedirectStatus] = useState('idle')
  const [redirectError, setRedirectError] = useState('')
  const redirectResultStarted = useRef(false)

  useEffect(() => {
    if (!user || !booted || !navigateAfterAuth) return
    // Persist a role only when the user picked one or none is stored yet;
    // an existing recruiter's stored role is never silently downgraded.
    const storedRole = state.profile.role
    const effectiveRole = roleTouched ? roleChoice : (storedRole || roleChoice)
    if (roleTouched || !storedRole) updateProfile({ role: roleChoice })
    nav(effectiveRole === 'recruiter' ? '/dashboard' : '/profile')
    setNavigateAfterAuth(false)
  }, [user, booted, navigateAfterAuth, nav, roleChoice, roleTouched, state.profile.role, updateProfile])

  useEffect(() => {
    if (redirectStatus === 'idle' || redirectStatus === 'checking') return
    if (user) {
      setNavigateAfterAuth(true)
      setRedirectStatus('idle')
      return
    }
    if (!booted) return

    if (redirectStatus === 'error') {
      setError(redirectError)
    } else if (redirectStatus === 'success') {
      setError('Google returned successfully, but Firebase did not restore the signed-in session. Check Firebase Authentication settings and try again.')
    } else {
      const hostname = window.location.hostname
      setError(`Google sign-in did not complete for "${hostname}". Add this hostname in Firebase Console → Authentication → Settings → Authorized domains, and confirm the Google provider is enabled.`)
    }
    setRedirectStatus('idle')
  }, [redirectStatus, redirectError, user, booted])

  // Resolve OAuth immediately after redirect; private profile loading can finish later.
  useEffect(() => {
    if (redirectResultStarted.current) return
    let pending = ''
    try {
      pending = sessionStorage.getItem('cc_google_redirect') || ''
    } catch { /* private mode */ }
    if (!pending) return
    redirectResultStarted.current = true
    try {
      sessionStorage.removeItem('cc_google_redirect')
    } catch { /* ignore */ }

    setRedirectStatus('checking')
    backend.getGoogleRedirectResult()
      .then((result) => {
        if (result?.user) {
          setNavigateAfterAuth(true)
          setRedirectStatus('success')
        } else {
          setRedirectStatus('empty')
        }
      })
      .catch((err) => {
        setRedirectError(friendlyError(err, 'Google sign-in failed after redirect'))
        setRedirectStatus('error')
      })
  }, [])

  const signInGoogle = async () => {
    setBusy(true)
    setError('')
    try {
      await backend.signInGoogle()
      setNavigateAfterAuth(true)
    } catch (err) {
      setError(friendlyError(err, 'Google sign-in failed'))
    } finally {
      setBusy(false)
    }
  }

  // Step 1: ask the user for consent (explains the Google permission screen).
  const requestGoogleSignIn = () => {
    setError('')
    setGoogleConsent(true)
  }

  // Step 2: only after consent do we hand over to Google's own permission flow.
  const continueGoogleSignIn = async () => {
    setGoogleConsent(false)
    // OAuth cannot run inside an embedded frame (preview sandboxes) — say so
    // upfront instead of failing halfway with a cryptic error.
    try {
      if (window.self !== window.top) {
        setError(FRAMED_ERROR)
        return
      }
    } catch {
      setError(FRAMED_ERROR)
      return
    }
    await signInGoogle()
  }

  const submitEmail = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await backend.signInEmail(email, password, name, isSignup)
      setNavigateAfterAuth(true)
    } catch (err) {
      setError(friendlyError(err, 'Sign-in failed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-3xl shadow-xl shadow-brand-600/30">🎯</div>
        <h1 className="text-2xl font-bold text-white">{t('login.title')}</h1>
      </div>

      {!firebaseEnabled ? (
        <Card className="text-center">
          <div className="text-3xl">🔐</div>
          <h2 className="mt-3 font-bold text-white">{t('login.authUnavailable')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">{t('login.authUnavailableSub')}</p>
          <LinkButton to="/" variant="secondary" className="mt-5">Back to Lakshya AI</LinkButton>
        </Card>
      ) : (
        <Card>
          <div className="mb-4">
            <p className="mb-2 text-center text-xs font-bold uppercase tracking-wider text-slate-500">
              I'm joining as
            </p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Account role">
              {[
                { id: 'student', icon: '🎓', label: 'Student', hint: 'Profile, projects, guides' },
                { id: 'recruiter', icon: '🤝', label: 'Recruiter', hint: 'Discover & hire talent' },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={roleChoice === option.id}
                  data-testid={`role-${option.id}`}
                  onClick={() => {
                    setRoleChoice(option.id)
                    setRoleTouched(true)
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    roleChoice === option.id
                      ? 'border-brand-500 bg-brand-500/15 shadow-lg shadow-brand-600/20'
                      : 'border-slate-700 bg-slate-950 hover:border-slate-600'
                  }`}
                >
                  <p className="text-sm font-bold text-white">
                    {option.icon} {option.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-tight text-slate-500">{option.hint}</p>
                </button>
              ))}
            </div>
          </div>

          <Button variant="secondary" className="w-full" onClick={requestGoogleSignIn} disabled={busy}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18A10.97 10.97 0 001 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            {t('login.google')}
          </Button>

          <div className="my-4 flex items-center gap-3 text-xs text-slate-500">
            <div className="h-px flex-1 bg-slate-700" /> OR <div className="h-px flex-1 bg-slate-700" />
          </div>

          <form onSubmit={submitEmail} className="space-y-3">
            {isSignup && (
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder={t('login.name')} required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500" />
            )}
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t('login.email')} required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500" />
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t('login.password')} required minLength={6}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500" />
            {error && <p className="text-sm text-rose-400">{error}</p>}
            <Button className="w-full" disabled={busy}>{busy ? t('common.loading') : isSignup ? t('login.signup') : t('login.signin')}</Button>
          </form>

          <button onClick={() => setIsSignup((value) => !value)} className="mt-4 w-full text-center text-sm font-medium text-brand-400 hover:text-brand-300">
            {isSignup ? t('login.switchToSignin') : t('login.switchToSignup')}
          </button>
        </Card>
      )}

      {/* Google permission consent — asked BEFORE handing over to Google */}
      {googleConsent && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setGoogleConsent(false) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="google-consent-title"
            data-testid="google-consent"
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-xl">
                🔐
              </span>
              <h3 id="google-consent-title" className="text-lg font-bold text-white">
                Google sign-in permission
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Continue karne par aap Google ki apni permission screen par le jaoge jahan aapko
              <strong className="text-white"> Allow </strong> dabana hoga. Google sirf ye basic details
              share karega:
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-300">
              <li className="flex items-center gap-2"><span className="text-emerald-400">✓</span> Aapka naam (display name)</li>
              <li className="flex items-center gap-2"><span className="text-emerald-400">✓</span> Email address</li>
              <li className="flex items-center gap-2"><span className="text-emerald-400">✓</span> Profile photo</li>
            </ul>
            <p className="mt-3 rounded-xl border border-slate-700 bg-slate-950/70 p-3 text-xs leading-relaxed text-slate-500">
              Na koi password, na koi aur data. Aap Google account ke Security settings se permission
              kabhi bhi wapas le sakte ho.
            </p>
            <div className="mt-5 flex gap-2">
              <Button onClick={continueGoogleSignIn} disabled={busy} data-testid="google-consent-continue">
                {busy ? 'Redirecting…' : 'Continue to Google →'}
              </Button>
              <Button variant="ghost" onClick={() => setGoogleConsent(false)} disabled={busy}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
