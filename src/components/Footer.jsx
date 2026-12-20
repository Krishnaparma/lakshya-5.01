import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../store.jsx'
import { useLang } from '../i18n.jsx'
import { Button } from './ui.jsx'

export default function Footer() {
  const { addFeedback, hackathons, state } = useApp()
  const isRecruiter = state.profile.role === 'recruiter'
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [rating, setRating] = useState(5)
  const [sent, setSent] = useState(false)

  const submit = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    addFeedback({ text: text.trim(), rating })
    setText('')
    setSent(true)
    setTimeout(() => {
      setSent(false)
      setOpen(false)
    }, 1200)
  }

  return (
    <footer className="mt-16 border-t border-slate-800 bg-slate-950">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 font-bold text-white">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700">🧭</span>
            Lakshya AI
          </div>
          <p className="mt-3 text-sm text-slate-400">{t('footer.rights')}</p>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">Platform</p>
          <div className="flex flex-col gap-2 text-sm text-slate-400">
            <Link className="hover:text-brand-300" to="/chat">{t('nav.chat')}</Link>
            {!isRecruiter && <Link className="hover:text-brand-300" to="/projects">{t('nav.projects')}</Link>}
            <Link className="hover:text-brand-300" to="/hackathons">{t('nav.hackathons')}</Link>
            {!isRecruiter && <Link className="hover:text-brand-300" to="/resume">{t('nav.resume')}</Link>}
          </div>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">Legal & help</p>
          <div className="flex flex-col gap-2 text-sm text-slate-400">
            <Link className="hover:text-brand-300" to="/privacy">{t('footer.privacy')}</Link>
            <button className="text-left hover:text-brand-300" onClick={() => setOpen(true)}>
              {t('footer.feedback')}
            </button>
            <a className="hover:text-brand-300" href={hackathons.telegram} target="_blank" rel="noreferrer">
              Telegram community
            </a>
          </div>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">Language</p>
          <p className="text-sm text-slate-400">English · हिंदी</p>
          <p className="mt-4 text-xs text-slate-600">
            Role data has a 2–3 month refresh workflow; archive and verify sources before publishing.
          </p>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setOpen(false)}>
          <form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl animate-pop"
          >
            <h3 className="text-lg font-bold text-white">{t('footer.feedback')}</h3>
            <p className="mt-1 text-sm text-slate-400">Tell us what worked and what didn't — it shapes the next release.</p>
            <div className="mt-4 flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setRating(n)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-bold ${
                    rating === n ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              required
              placeholder="Feedback…"
              className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-200 outline-none focus:border-brand-500"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" variant="success">
                {sent ? '✓ Sent' : t('common.save')}
              </Button>
            </div>
          </form>
        </div>
      )}
    </footer>
  )
}
