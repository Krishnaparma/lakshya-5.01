import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as backend from '../services/backend'
import { firebaseEnabled } from '../services/firebase'
import { useApp } from '../store.jsx'
import { useLang } from '../i18n.jsx'
import { Button, Card, LinkButton } from '../components/ui.jsx'

export default function Login() {
  const { t } = useLang()
  const { user } = useApp()
  const nav = useNavigate()
  const [isSignup, setIsSignup] = useState(false)
  const [navigateAfterAuth, setNavigateAfterAuth] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user && navigateAfterAuth) {
      nav('/profile')
      setNavigateAfterAuth(false)
    }
  }, [user, navigateAfterAuth, nav])

  const signInGoogle = async () => {
    setBusy(true)
    setError('')
    try {
      await backend.signInGoogle()
      setNavigateAfterAuth(true)
    } catch (err) {
      setError(err.message || 'Google sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  const submitEmail = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await backend.signInEmail(email, password, name, isSignup)
      setNavigateAfterAuth(true)
    } catch (err) {
      setError(err.message?.replace('Firebase: ', '') || 'Sign-in failed')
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
          <Button variant="secondary" className="w-full" onClick={signInGoogle} disabled={busy}>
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
    </div>
  )
}
