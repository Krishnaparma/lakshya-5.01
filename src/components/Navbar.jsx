import { Link, NavLink } from 'react-router-dom'
import { useApp } from '../store.jsx'
import { useLang } from '../i18n.jsx'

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
  const { user, signOut } = useApp()
  const { t, lang, setLang } = useLang()

  const navClass = ({ isActive }) =>
    `whitespace-nowrap rounded-lg px-2 py-2 text-xs font-medium transition sm:px-3 sm:text-sm ${
      isActive ? 'bg-brand-500/15 text-brand-300' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-bold text-white">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg shadow-lg shadow-brand-600/30">
            🧭
          </span>
          <span className="hidden sm:block">
            Lakshya <span className="text-brand-400">AI</span>
          </span>
        </Link>

        <nav className="flex min-w-0 flex-1 items-center justify-end gap-0.5 overflow-x-auto sm:gap-1 lg:justify-center [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={navClass}>
              {t(l.key)}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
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
                  <p className="truncate text-sm font-semibold text-white">{user.name || 'Student'}</p>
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
        </div>
      </div>
    </header>
  )
}
