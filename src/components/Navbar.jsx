import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useApp } from '../store.jsx'
import { useLang } from '../i18n.jsx'

// Reads the theme the inline script in index.html already applied (no flash).
// Default is light — dark only when explicitly chosen earlier.
function readTheme() {
  try {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme)
  try {
    localStorage.setItem('lakshya_theme', theme)
  } catch { /* private mode */ }
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f4f7fc' : '#0f172a')
}

const links = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/chat', key: 'nav.chat' },
  { to: '/match', key: 'nav.match' },
  { to: '/hackathons', key: 'nav.hackathons' },
  { to: '/projects', key: 'nav.projects' },
  { to: '/resume', key: 'nav.resume' },
  { to: '/community', key: 'nav.community' },
]

export default function Navbar() {
  const { user, state, signOut } = useApp()
  const { t, lang, setLang } = useLang()
  const [theme, setTheme] = useState(readTheme)
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  // Recruiters get their own Dashboard + Discover instead of the student home/build tools.
  const isRecruiter = state.profile.role === 'recruiter'
  const navLinks = [
    ...(isRecruiter
      ? [{ to: '/dashboard', key: 'nav.dashboard' }, { to: '/discover', key: 'nav.discover' }]
      : []),
    ...links.filter(
      (l) => !isRecruiter || (l.to !== '/' && l.to !== '/match' && l.to !== '/resume' && l.to !== '/projects'),
    ),
  ]

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    applyTheme(next)
  }

  const navClass = ({ isActive }) =>
    `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-brand-500/15 text-brand-300' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2 font-bold text-white">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg shadow-lg shadow-brand-600/30">
            🧭
          </span>
          <span className="hidden sm:block">
            Lakshya <span className="text-brand-400">AI</span>
          </span>
        </Link>

        <nav aria-label={t('nav.primary')} className="hidden flex-1 items-center justify-center gap-1 xl:flex">
          {navLinks.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
              {t(l.key)}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            data-testid="theme-toggle"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-700 text-sm leading-none text-slate-300 transition hover:border-brand-500 hover:text-brand-300"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          <button
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:border-brand-500 hover:text-brand-300"
            title={t('nav.language')}
          >
            {lang === 'en' ? 'हिंदी' : 'EN'}
          </button>

          {user ? (
            <div className="group relative">
              <button className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-slate-700 bg-slate-800 text-sm font-bold text-brand-300">
                {user.photo ? (
                  <img src={user.photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  (user.name || user.email || 'U').slice(0, 1).toUpperCase()
                )}
              </button>
              <div className="invisible absolute right-0 top-10 w-52 rounded-xl border border-slate-700 bg-slate-900 p-2 opacity-0 shadow-2xl transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                <div className="border-b border-slate-800 px-2 pb-2 pt-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {user.name || (isRecruiter ? 'Recruiter' : 'Student')}
                    {isRecruiter && (
                      <span className="ml-1.5 rounded bg-brand-500/20 px-1.5 py-0.5 text-[10px] font-bold text-brand-300">
                        Recruiter
                      </span>
                    )}
                  </p>
                  <p className="truncate text-xs text-slate-400">{user.email}</p>
                </div>
                <Link to="/profile" className="mt-1 block rounded-lg px-2 py-1.5 text-sm text-slate-300 hover:bg-slate-800">
                  {t('nav.profile')}
                </Link>
                <Link to="/admin" className="block rounded-lg px-2 py-1.5 text-sm text-slate-300 hover:bg-slate-800">
                  {t('nav.admin')}
                </Link>
                <button
                  onClick={signOut}
                  className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-rose-400 hover:bg-slate-800"
                >
                  {t('nav.logout')}
                </button>
              </div>
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-500"
            >
              {t('nav.login')}
            </Link>
          )}

          <button
            type="button"
            aria-label={t(menuOpen ? 'nav.closeMenu' : 'nav.menu')}
            aria-expanded={menuOpen}
            aria-controls="mobile-primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-700 text-slate-300 transition hover:border-brand-500 hover:text-brand-300 xl:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              {menuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <nav
        id="mobile-primary-navigation"
        aria-label={t('nav.primary')}
        aria-hidden={!menuOpen}
        className={`${menuOpen ? 'block' : 'hidden'} border-t border-slate-800 bg-slate-950 px-4 py-3 xl:hidden sm:px-6`}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-2 sm:grid-cols-3">
          {navLinks.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
              {t(l.key)}
            </NavLink>
          ))}
          {user && (
            <>
              <NavLink to="/profile" className={navClass}>{t('nav.profile')}</NavLink>
              <NavLink to="/admin" className={navClass}>{t('nav.admin')}</NavLink>
              <button
                type="button"
                onClick={() => {
                  signOut()
                  setMenuOpen(false)
                }}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-400 transition hover:bg-slate-800"
              >
                {t('nav.logout')}
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}
