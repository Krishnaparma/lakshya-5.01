// Recruiter discover: browse opted-in student portfolios and send connect requests.
// Contact details are never listed; a student's email is shared only after they accept.
import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Card, Pill, Button, SectionTitle, VerifiedBadge, Empty } from '../components/ui.jsx'
import { useApp } from '../store.jsx'
import { loadPublicProfiles, sendConnectRequest } from '../services/backend.js'
import { firebaseEnabled } from '../services/firebase.js'

const inputCls =
  'w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500'
const labelCls = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500'

function statusPill(status) {
  if (status === 'accepted') return <Pill color="green">Accepted</Pill>
  if (status === 'declined') return <Pill color="rose">Declined</Pill>
  return <Pill color="amber">Pending</Pill>
}

/** Shared "your connect requests" panel (Dashboard + Discover). */
export function RequestList({ rows }) {
  if (!rows?.length) return null
  return (
    <Card className="mb-6">
      <h3 className="mb-3 font-bold text-white">📨 Your connect requests</h3>
      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-200">{row.toName}</p>
              {row.status === 'accepted' && row.email && (
                <a href={`mailto:${row.email}`} className="text-xs font-semibold text-brand-300 hover:text-brand-200">
                  {row.email} ↗
                </a>
              )}
            </div>
            {statusPill(row.status)}
          </div>
        ))}
      </div>
    </Card>
  )
}

/** Recruiter identity shown with every connect request. Reused by Profile. */
export function RecruiterSettings() {
  const { state, updateProfile } = useApp()
  const p = state.profile
  return (
    <Card className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-white">🤝 Your recruiter profile</h3>
        <Pill color="cyan">Shown with your connect requests</Pill>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Students see this when you reach out — keep it short and professional.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className={labelCls} htmlFor="rec-name">Your name</label>
          <input id="rec-name" className={inputCls} value={p.name} onChange={(e) => updateProfile({ name: e.target.value })} placeholder="e.g. Riya Sharma" />
        </div>
        <div>
          <label className={labelCls} htmlFor="rec-org">Organisation</label>
          <input id="rec-org" className={inputCls} value={p.org} onChange={(e) => updateProfile({ org: e.target.value })} placeholder="e.g. TCS, StartupX" />
        </div>
        <div>
          <label className={labelCls} htmlFor="rec-position">Your position</label>
          <input id="rec-position" className={inputCls} value={p.position} onChange={(e) => updateProfile({ position: e.target.value })} placeholder="e.g. Talent Acquisition" />
        </div>
        <div>
          <label className={labelCls} htmlFor="rec-about">Hiring for</label>
          <input id="rec-about" className={inputCls} value={p.about} onChange={(e) => updateProfile({ about: e.target.value })} placeholder="e.g. Data Science interns" />
        </div>
      </div>
    </Card>
  )
}

export default function Discover() {
  const { user, booted, state, patch } = useApp()
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [sortCgpa, setSortCgpa] = useState(false)
  const [openFor, setOpenFor] = useState(null)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState(null)

  const isRec = state.profile.role === 'recruiter'

  useEffect(() => {
    let alive = true
    loadPublicProfiles()
      .then((items) => { if (alive) setProfiles(items || []) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = profiles.filter((s) => s.id !== user?.uid)
    if (q) {
      list = list.filter((s) =>
        [s.name, s.headline, s.college, ...(s.skills || [])]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(q)),
      )
    }
    if (sortCgpa) {
      list = [...list].sort((a, b) => (parseFloat(b.cgpa) || 0) - (parseFloat(a.cgpa) || 0))
    }
    return list
  }, [profiles, query, sortCgpa, user])

  const send = async (student) => {
    if (sending) return
    const fromName = state.profile.name || user?.name || ''
    if (!fromName) {
      setNotice({ kind: 'err', text: 'Add your name to your recruiter profile first (card above).' })
      return
    }
    const at = new Date().toISOString()
    const req = {
      id: 'r' + Date.now(),
      fromUid: user.uid,
      fromName,
      fromEmail: state.profile.email || user?.email || '',
      fromOrg: state.profile.org || '',
      fromPosition: state.profile.position || '',
      message: message.trim(),
      at,
    }
    const sentRow = { id: req.id, toUid: student.id, toName: student.name || 'Student', status: 'pending', at, email: '' }
    setSending(true)
    setNotice(null)
    try {
      await sendConnectRequest(student.id, req, sentRow)
      patch((s) => ({ ...s, sentRequests: [sentRow, ...(s.sentRequests || [])] }))
      setNotice({ kind: 'ok', text: `✓ Connect request sent to ${student.name || 'student'} — you'll see the status under "Your connect requests".` })
      setOpenFor(null)
      setMessage('')
    } catch (err) {
      setNotice({ kind: 'err', text: err.message || 'Could not send the request — try again.' })
    } finally {
      setSending(false)
    }
  }

  if (booted && user && !isRec) return <Navigate to="/profile" replace />

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <SectionTitle
        eyebrow="Recruiter"
        title="Discover student talent"
        sub="Public portfolios only — skills, education and projects. Contact details stay private until a student accepts your connect request."
      />

      {!firebaseEnabled && (
        <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          Student discovery becomes available after Lakshya AI Firebase services are configured.
        </div>
      )}

      <RecruiterSettings />

      {notice && (
        <div
          role="status"
          className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
            notice.kind === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {notice.text}
        </div>
      )}

      <RequestList rows={state.sentRequests || []} />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input
          className={`${inputCls} max-w-sm flex-1`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, skill, college…"
          aria-label="Search students"
        />
        <button
          onClick={() => setSortCgpa((v) => !v)}
          aria-label="Sort by CGPA"
          aria-pressed={sortCgpa}
          className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
            sortCgpa ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
          }`}
        >
          📊 Sort by CGPA{sortCgpa ? ' ↓' : ''}
        </button>
        <Pill color="cyan">{visible.length} student{visible.length === 1 ? '' : 's'}</Pill>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">Loading student portfolios…</div>
      ) : visible.length === 0 ? (
        <Empty
          icon="🔍"
          title={query ? 'No students match that search' : 'No public student portfolios yet'}
          sub={query ? 'Try a different name, skill or college.' : 'Students appear here as soon as they keep their profile public (default for new accounts).'}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {visible.map((student) => {
            const cgpaNum = parseFloat(student.cgpa)
            const educationLine = [student.degree, student.branch, student.gradYear].filter(Boolean).join(' · ')
            return (
              <Card key={student.id} className="flex flex-col">
                <div className="flex items-start gap-3">
                  <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-500/40 to-slate-800 text-lg font-bold text-brand-200">
                    {student.avatar ? (
                      <img src={student.avatar} alt="" className="h-full w-full object-cover" />
                    ) : (
                      (student.name || 'L').slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate font-bold text-white">{student.name}</h4>
                    <p className="truncate text-sm text-slate-400">{student.headline}</p>
                    {student.college && <p className="truncate text-xs text-slate-500">{student.college}</p>}
                    {educationLine && <p className="truncate text-xs text-slate-500">{educationLine}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {!Number.isNaN(cgpaNum) && (
                      <Pill color="green">{cgpaNum.toFixed(2)} CGPA</Pill>
                    )}
                    {!Number.isNaN(cgpaNum) && cgpaNum >= 9 && <Pill color="amber">⭐ Topper</Pill>}
                  </div>
                </div>

                {(student.skills || []).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {student.skills.map((skill) => <Pill key={skill} color="cyan">{skill}</Pill>)}
                  </div>
                )}

                {(student.github || (student.projects || []).length > 0) && (
                  <div className="mt-3 space-y-2">
                    {student.github && (
                      <a href={student.github} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand-300 hover:text-brand-200">
                        GitHub profile ↗
                      </a>
                    )}
                    {(student.projects || []).map((project) => (
                      <div key={project.id || project.title} className="rounded-xl bg-slate-950/60 px-3 py-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-slate-200">{project.title}</p>
                          {project.verified && <VerifiedBadge />}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{project.desc}</p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {(project.tech || []).map((tech) => <Pill key={tech}>{tech}</Pill>)}
                        </div>
                        <div className="mt-2 flex gap-3 text-xs">
                          {project.github && <a href={project.github} target="_blank" rel="noopener noreferrer" className="text-brand-300">GitHub ↗</a>}
                          {project.preview && <a href={project.preview} target="_blank" rel="noopener noreferrer" className="text-brand-300">Preview ↗</a>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {openFor === student.id ? (
                  <form onSubmit={(e) => { e.preventDefault(); send(student) }} className="mt-3 space-y-2">
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Hi! We liked your work — open to an internship chat? (optional)"
                      aria-label="Connect message"
                    />
                    <div className="flex gap-2">
                      <Button type="submit" disabled={sending}>{sending ? 'Sending…' : '📨 Send request'}</Button>
                      <Button type="button" variant="ghost" onClick={() => { setOpenFor(null); setMessage('') }}>Cancel</Button>
                    </div>
                  </form>
                ) : (
                  <Button className="mt-3 self-start" onClick={() => { setOpenFor(student.id); setMessage('') }}>
                    🤝 Connect
                  </Button>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
