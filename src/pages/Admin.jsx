// Admin tools: manage platform role/hackathon content and record human project reviews.
// Firestore rules also require the trusted Firebase admin custom claim.
import { useEffect, useState } from 'react'
import { useApp } from '../store.jsx'
import { Card, Pill, Button, SectionTitle, Empty } from '../components/ui.jsx'

const pretty = (value) => JSON.stringify(value, null, 2)
const inputCls = 'w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500'

function validateRoles(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'Role data must be a JSON object.'
  const roles = Object.entries(value).filter(([key]) => key !== 'meta')
  if (!roles.length) return 'Add at least one role.'
  for (const [key, role] of roles) {
    if (!Array.isArray(role.must_have) || !Array.isArray(role.good_to_have)) return `“${key}” needs must_have and good_to_have arrays.`
    if (!Array.isArray(role.field) || !role.label) return `“${key}” needs a label and field array.`
  }
  return ''
}

function validateHackathons(value) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.upcoming) || !Array.isArray(value.wins)) {
    return 'Hackathon data needs upcoming and wins arrays.'
  }
  if (!value.telegram || !/^https:\/\/t\.me\//.test(value.telegram)) return 'Add the Lakshya AI Telegram group URL.'
  for (const event of value.upcoming) {
    if (!event.name || !event.deadline || !event.link) return 'Every event needs a name, deadline and official registration link.'
  }
  return ''
}

export default function Admin() {
  const { user, state, roles, hackathons, adminConfig, updateAdminConfig, updateProject } = useApp()
  const adminEmails = (import.meta.env.VITE_ADMIN_EMAILS || '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean)
  const canAdmin = Boolean(user?.email && adminEmails.includes(user.email.toLowerCase()))
  const [tab, setTab] = useState('roles')
  const [roleText, setRoleText] = useState(() => pretty(roles))
  const [hackathonText, setHackathonText] = useState(() => pretty(hackathons))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reviewNotes, setReviewNotes] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => setRoleText(pretty(roles)), [roles])
  useEffect(() => setHackathonText(pretty(hackathons)), [hackathons])

  const notify = (message) => {
    setNotice(message)
    setTimeout(() => setNotice(''), 2600)
  }

  const saveRoles = async () => {
    setSaving(true)
    setError('')
    try {
      const data = JSON.parse(roleText)
      const problem = validateRoles(data)
      if (problem) { setError(problem); return }
      await updateAdminConfig({ roles: data })
      notify('Role guides saved for the Lakshya AI platform.')
    } catch (err) {
      setError(`Could not save role guides: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  const saveHackathons = async () => {
    setSaving(true)
    setError('')
    try {
      const data = JSON.parse(hackathonText)
      const problem = validateHackathons(data)
      if (problem) { setError(problem); return }
      await updateAdminConfig({ hackathons: data })
      notify('Hackathon content saved for the Lakshya AI platform.')
    } catch (err) {
      setError(`Could not save hackathon content: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  const review = (project, verified) => {
    const note = reviewNotes[project.id]?.trim() || ''
    if (verified && note.length < 8) {
      setError('Add a short human review note (at least 8 characters) before awarding a Verified badge.')
      return
    }
    setError('')
    updateProject(project.id, {
      verified,
      reviewNote: verified ? note : '',
      reviewedAt: verified ? new Date().toISOString() : '',
      reviewer: verified ? user.email : '',
    })
    notify(verified ? `Reviewed “${project.title}” and awarded Verified.` : `Removed Verified from “${project.title}”.`)
  }

  const addEventDraft = () => {
    try {
      const data = JSON.parse(hackathonText)
      const next = {
        ...data,
        upcoming: [...data.upcoming, {
          id: `event-${Date.now()}`,
          name: 'New event — replace with official details',
          deadline: '',
          eligibility: '',
          mode: '',
          link: '',
          tag: 'Hackathon',
        }],
      }
      setHackathonText(pretty(next))
      setTab('hackathons')
      setError('Draft added. Replace every event field with verified official information before saving.')
    } catch {
      setError('Fix the hackathon JSON first, then add an event.')
    }
  }

  if (!canAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Empty
          icon="🔐"
          title="Admin access is restricted"
          sub="Ask the site administrator to grant your account access and configure the matching Firebase admin custom claim."
          action={<Pill color="amber">Signed in as {user?.email || 'not signed in'}</Pill>}
        />
      </div>
    )
  }

  const tabs = [['roles', '📚 Role guides'], ['hackathons', '🏁 Hackathons'], ['reviews', '✅ Project reviews']]

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <SectionTitle eyebrow="Admin panel" title="Manage Lakshya AI content" sub="Update role guides and the Telegram-linked hackathon board, or document a human portfolio review." />
      <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
        Admin allowlist matched: {user.email}. Firestore security rules also check the Firebase admin custom claim.
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map(([id, label]) => (
          <button key={id} onClick={() => { setTab(id); setError('') }} className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === id ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>{label}</button>
        ))}
      </div>

      {tab === 'roles' && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-bold text-white">Cached role guides</h3><p className="mt-1 text-xs text-slate-500">Only attach source counts and frequency classifications after posting URLs and skill extraction have been reviewed.</p></div>
            <div className="flex gap-2">
              {adminConfig.roles && <Button variant="ghost" disabled={saving} onClick={() => updateAdminConfig({ roles: null }).catch((err) => setError(err.message))}>Reset</Button>}
              <Button disabled={saving} onClick={saveRoles}>{saving ? 'Saving…' : 'Save role guides'}</Button>
            </div>
          </div>
          <textarea value={roleText} onChange={(event) => setRoleText(event.target.value)} rows={24} spellCheck={false} className={`${inputCls} font-mono text-xs leading-relaxed`} aria-label="Role data JSON editor" />
          <p className="mt-2 text-xs text-slate-500">For a versioned data refresh, update <code>/data/roles.json</code> and commit it with the posting source archive.</p>
        </Card>
      )}

      {tab === 'hackathons' && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-bold text-white">Telegram-linked event information</h3><p className="mt-1 text-xs text-slate-500">Verify dates, eligibility and registration links on the organiser's official page. Current links are also shared in the Lakshya AI Telegram group.</p></div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={addEventDraft}>+ Add event draft</Button>
              {adminConfig.hackathons && <Button variant="ghost" disabled={saving} onClick={() => updateAdminConfig({ hackathons: null }).catch((err) => setError(err.message))}>Reset</Button>}
              <Button disabled={saving} onClick={saveHackathons}>{saving ? 'Saving…' : 'Save updates'}</Button>
            </div>
          </div>
          <p className="mb-3 text-xs text-cyan-200">Telegram group: <a className="underline" href={hackathons.telegram} target="_blank" rel="noopener noreferrer">{hackathons.telegram}</a></p>
          <textarea value={hackathonText} onChange={(event) => setHackathonText(event.target.value)} rows={22} spellCheck={false} className={`${inputCls} font-mono text-xs leading-relaxed`} aria-label="Hackathon data JSON editor" />
        </Card>
      )}

      {tab === 'reviews' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 text-sm text-slate-400">
            Award a badge only after a human checks the repository, live preview and project evidence. Record a review note. This panel currently displays projects belonging to the signed-in account; it is not a global review queue.
          </div>
          {state.projects.length === 0 ? (
            <Empty icon="🧱" title="No projects in this account" sub="Project details appear here after they are added to the signed-in account." />
          ) : state.projects.map((project) => (
            <Card key={project.id}>
              <div className="flex flex-col gap-4 md:flex-row md:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-white">{project.title}</h3><Pill color={project.verified ? 'green' : 'amber'}>{project.verified ? 'Verified' : 'Awaiting review'}</Pill></div>
                  <p className="mt-1 text-sm text-slate-400">{project.desc}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    {project.github && <a className="text-brand-300 hover:text-brand-200" href={project.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>}
                    {project.demo && <a className="text-brand-300 hover:text-brand-200" href={project.demo} target="_blank" rel="noopener noreferrer">Preview ↗</a>}
                    {project.screenshot && <a className="text-brand-300 hover:text-brand-200" href={project.screenshot} target="_blank" rel="noopener noreferrer">Screenshot ↗</a>}
                  </div>
                  {project.verified && project.reviewNote && <div className="mt-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-200"><strong>Review:</strong> {project.reviewNote}<br /><span className="text-emerald-400/70">{project.reviewer} · {project.reviewedAt ? new Date(project.reviewedAt).toLocaleString() : ''}</span></div>}
                </div>
                <div className="w-full md:w-80">
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">Human review note</label>
                  <textarea rows={3} value={reviewNotes[project.id] ?? project.reviewNote ?? ''} onChange={(event) => setReviewNotes({ ...reviewNotes, [project.id]: event.target.value })} placeholder="What did you review? e.g. README, live preview, tests, contribution ownership…" className={inputCls} />
                  <div className="mt-2 flex flex-wrap gap-2"><Button variant="success" onClick={() => review(project, true)}>✓ Award Verified</Button>{project.verified && <Button variant="danger" onClick={() => review(project, false)}>Remove badge</Button>}</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {error && <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
      {notice && <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xl">✓ {notice}</div>}
      <p className="mt-8 text-xs text-slate-600">Admin UI access is not a security boundary by itself. Firestore custom claims and security rules enforce platform-content writes.</p>
    </div>
  )
}
