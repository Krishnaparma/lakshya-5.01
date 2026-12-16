// Small shared UI primitives
import { Link } from 'react-router-dom'

export function Button({ children, variant = 'primary', className = '', ...rest }) {
  const styles = {
    primary:
      'bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-600/25 focus-visible:ring-brand-400',
    secondary: 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700',
    ghost: 'bg-transparent hover:bg-slate-800/70 text-slate-300',
    danger: 'bg-rose-600/90 hover:bg-rose-500 text-white',
    success: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  }
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50 disabled:pointer-events-none ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function LinkButton({ to, children, variant = 'primary', className = '' }) {
  const styles = {
    primary: 'bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-600/25',
    secondary: 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700',
    outline: 'border border-brand-500 text-brand-300 hover:bg-brand-500/10',
    ghost: 'text-slate-300 hover:text-white',
  }
  return (
    <Link
      to={to}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${styles[variant]} ${className}`}
    >
      {children}
    </Link>
  )
}

export function Card({ children, className = '', ...rest }) {
  return (
    <div
      {...rest}
      className={`rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur ${className}`}
    >
      {children}
    </div>
  )
}

export function Pill({ children, color = 'slate' }) {
  const colors = {
    slate: 'bg-slate-800 text-slate-300 border-slate-700',
    brand: 'bg-brand-500/15 text-brand-300 border-brand-500/30',
    green: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    rose: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${colors[color]}`}>
      {children}
    </span>
  )
}

export function VerifiedBadge({ title = 'Reviewed by a mentor / hackathon panel' }) {
  return (
    <span
      title={title}
      className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300"
    >
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor" aria-hidden="true">
        <path d="M12 1.5l2.6 1.9 3.2-.1 1 3 2.7 1.7-1 3 1 3-2.7 1.7-1 3-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3L2.5 16l1-3-1-3 2.7-1.7 1-3 3.2.1L12 1.5z" />
        <path d="M10.6 15.9l-3.3-3.3 1.3-1.3 2 2 4.6-4.6 1.3 1.3-5.9 5.9z" fill="#052e16" />
      </svg>
      Verified
    </span>
  )
}

export function SectionTitle({ eyebrow, title, sub, center = false }) {
  return (
    <div className={`mb-8 ${center ? 'text-center' : ''}`}>
      {eyebrow && (
        <div className={`mb-2 text-xs font-bold uppercase tracking-widest text-brand-400 ${center ? 'mx-auto' : ''}`}>
          {eyebrow}
        </div>
      )}
      <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{title}</h2>
      {sub && <p className={`mt-2 max-w-2xl text-sm text-slate-400 sm:text-base ${center ? 'mx-auto' : ''}`}>{sub}</p>}
    </div>
  )
}

/** Shows a posting-count trust line only when archived source URLs are actually attached. */
export function TrustLine({ sources, lastUpdated, sourceList = [], className = '' }) {
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const [year, month] = String(lastUpdated || '').split('-')
  const pretty = year && month ? `${monthNames[Number(month) - 1] || month} ${year}` : lastUpdated
  const verifiedSources = Array.isArray(sourceList) ? sourceList : []
  return (
    <div className={`text-xs text-slate-400 ${className}`}>
      {verifiedSources.length > 0 ? (
        <>
          <p className="flex flex-wrap items-center gap-1.5">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Based on <strong className="text-slate-200">{sources || verifiedSources.length} archived job postings</strong>{pretty ? `, updated ${pretty}` : ''}. Refresh every 2–3 months.</span>
          </p>
          <details className="mt-1.5">
            <summary className="w-fit cursor-pointer text-brand-300 hover:text-brand-200">View posting sources ({verifiedSources.length})</summary>
            <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto pl-5">
              {verifiedSources.map((source, index) => (
                <li key={`${source.url}-${index}`}>
                  <a className="underline decoration-slate-600 underline-offset-2 hover:text-brand-200" href={source.url} target="_blank" rel="noreferrer">{[source.company, source.title].filter(Boolean).join(' — ') || source.url}</a>
                  {source.posted_at && <span className="text-slate-500"> · {source.posted_at}</span>}
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-2 text-[11px] text-amber-200/90">Job-posting sources are not attached for this role yet. Treat this as a study guide, not a verified frequency count.</p>
      )}
    </div>
  )
}

export function ProgressBar({ value, label, color = 'brand' }) {
  const bar = { brand: 'bg-brand-500', green: 'bg-emerald-500', amber: 'bg-amber-500' }[color]
  return (
    <div>
      {label && (
        <div className="mb-1.5 flex justify-between text-xs text-slate-400">
          <span>{label}</span>
          <span className="font-semibold text-slate-200">{value}%</span>
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full transition-all duration-500 ${bar}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

export function Empty({ icon = '🗂️', title, sub, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 px-6 py-12 text-center">
      <div className="mb-3 text-4xl">{icon}</div>
      <p className="font-semibold text-slate-200">{title}</p>
      {sub && <p className="mt-1 max-w-md text-sm text-slate-400">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
