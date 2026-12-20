// Phase 6 (projects half): the 15-project library + user projects + review rubric.
import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useApp } from '../store.jsx'
import { useLang } from '../i18n.jsx'
import { Card, Pill, Button, SectionTitle, Empty, VerifiedBadge, LinkButton } from '../components/ui.jsx'
import { uploadImage } from '../services/storage.js'
import projectsJson from '@data/projects.json'

const emptyForm = { title: '', desc: '', tech: '', github: '', demo: '', screenshot: '' }

export default function Projects() {
  const { state, addProject, updateProject, removeProject, user, roles: rolesData } = useApp()
  const roles = Object.fromEntries(Object.entries(rolesData).filter(([key]) => key !== 'meta'))
  const { t } = useLang()
  const [filter, setFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [screenshotFile, setScreenshotFile] = useState(null)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const lib = projectsJson.projects.filter((p) => filter === 'all' || p.role === filter)

  const requestReview = (project) => updateProject(project.id, { reviewRequested: true, reviewRequestedAt: new Date().toISOString() })

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    setSaving(true)
    try {
      let screenshot = form.screenshot.trim()
      if (screenshotFile) {
        screenshot = await uploadImage(screenshotFile, `users/${user.uid}/projects/${Date.now()}`)
      }
      addProject({
        title: form.title,
        desc: form.desc,
        tech: form.tech.split(',').map((s) => s.trim()).filter(Boolean),
        github: form.github,
        demo: form.demo,
        screenshot,
      })
      setForm(emptyForm)
      setScreenshotFile(null)
      setShowForm(false)
    } catch (err) {
      setFormError(err.message || 'Could not save project.')
    } finally {
      setSaving(false)
    }
  }

  // The project library is a student workspace — recruiters land on their dashboard.
  if (state.profile.role === 'recruiter') return <Navigate to="/dashboard" replace />

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <SectionTitle
        eyebrow="Projects"
        title="15 project briefs to build an industry-ready portfolio"
        sub="Choose a role-based brief, push your work to GitHub, then request a human review. A Verified badge is reserved for projects that have actually been reviewed."
      />

      {/* filters */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`rounded-xl px-3 py-2 text-sm font-semibold ${filter === 'all' ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
        >
          All roles
        </button>
        {Object.entries(roles).map(([key, r]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`rounded-xl px-3 py-2 text-sm font-semibold ${filter === key ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* library */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lib.map((p) => (
          <Card key={p.id} className="flex flex-col transition hover:-translate-y-1 hover:border-brand-600/60">
            <div className="flex items-start justify-between gap-2">
              <Pill color={p.difficulty === 'Hard' ? 'rose' : p.difficulty === 'Medium' ? 'amber' : 'green'}>
                {p.difficulty}
              </Pill>
              <Pill>{roles[p.role]?.label}</Pill>
            </div>
            <h3 className="mt-3 font-bold text-white">{p.title}</h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-400">{p.desc}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.tech.map((tech) => (
                <Pill key={tech} color="cyan">
                  {tech}
                </Pill>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <LinkButton to={`/chat?project=${p.id}`} variant="outline" className="flex-1 !py-2 text-xs">
                Ask chatbot for steps
              </LinkButton>
              {!user && (
                <LinkButton to="/login" variant="ghost" className="!py-2 text-xs">
                  Sign in to track
                </LinkButton>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* my projects */}
      <div className="mt-14">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white">My projects</h3>
            <p className="text-sm text-slate-500">Added by you · {state.projects.length} total</p>
          </div>
          {user ? (
            <Button onClick={() => setShowForm((s) => !s)}>{showForm ? t('common.cancel') : '+ Add project'}</Button>
          ) : (
            <LinkButton to="/login">Sign in to add projects</LinkButton>
          )}
        </div>

        {showForm && user && (
          <Card className="mb-6 animate-pop">
            <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Project title *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500"
              />
              <input
                placeholder="Tech (comma separated): React, Firebase"
                value={form.tech}
                onChange={(e) => setForm({ ...form, tech: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500"
              />
              <textarea
                required
                rows={3}
                placeholder="Description — problem solved, your role, outcome *"
                value={form.desc}
                onChange={(e) => setForm({ ...form, desc: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500 sm:col-span-2"
              />
              <input
                placeholder="GitHub link"
                value={form.github}
                onChange={(e) => setForm({ ...form, github: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500"
              />
              <input
                placeholder="Live project preview URL"
                value={form.demo}
                onChange={(e) => setForm({ ...form, demo: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500"
              />
              <input
                placeholder="Screenshot URL (optional)"
                value={form.screenshot}
                onChange={(e) => setForm({ ...form, screenshot: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500 sm:col-span-2"
              />
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">Or upload a screenshot</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setScreenshotFile(e.target.files?.[0] || null)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-200"
                />
                <p className="mt-1 text-xs text-slate-500">PNG/JPG up to 5 MB · stored in your Lakshya AI Firebase account.{screenshotFile ? ` Selected: ${screenshotFile.name}` : ''}</p>
              </div>
              {formError && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300 sm:col-span-2">{formError}</p>}
              <div className="sm:col-span-2">
                <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save project'}</Button>
              </div>
            </form>
          </Card>
        )}

        {state.projects.length === 0 ? (
          <Empty
            icon="🧱"
            title="No projects yet"
            sub="Add your first project above — after a mentor or hackathon review it earns the Verified badge."
            action={!user ? <LinkButton to="/login">Sign in to add projects</LinkButton> : null}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {state.projects.map((p) => (
              <Card key={p.id} className="flex flex-col">
                {p.screenshot && <img src={p.screenshot} alt={`${p.title} screenshot`} className="mb-3 max-h-40 w-full rounded-xl border border-slate-800 object-cover" />}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {p.verified ? <VerifiedBadge /> : p.reviewRequested ? <Pill color="cyan">Review requested</Pill> : <Pill color="amber">Unreviewed</Pill>}
                  </div>
                  <button
                    onClick={() => removeProject(p.id)}
                    className="text-xs text-slate-500 hover:text-rose-400"
                    title="Remove"
                  >
                    ✕
                  </button>
                </div>
                <h4 className="mt-2 font-bold text-white">{p.title}</h4>
                <p className="mt-1 flex-1 text-sm text-slate-400">{p.desc}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(p.tech || []).map((tech) => (
                    <Pill key={tech} color="cyan">
                      {tech}
                    </Pill>
                  ))}
                </div>
                <div className="mt-3 flex gap-3 text-xs font-semibold">
                  {p.github && (
                    <a href={p.github} target="_blank" rel="noreferrer" className="text-brand-400 hover:text-brand-300">
                      GitHub ↗
                    </a>
                  )}
                  {p.demo && (
                    <a href={p.demo} target="_blank" rel="noreferrer" className="text-brand-400 hover:text-brand-300">
                      Preview ↗
                    </a>
                  )}
                </div>
                {!p.verified && !p.reviewRequested && (
                  <div className="mt-3">
                    <Button
                      variant="outline"
                      className="w-full !py-2 text-xs"
                      disabled={!p.github && !p.demo && !p.screenshot}
                      onClick={() => requestReview(p)}
                    >
                      📨 Request human review
                    </Button>
                    {!p.github && !p.demo && !p.screenshot && <p className="mt-1 text-[11px] text-slate-500">Add a GitHub link, live preview or screenshot before requesting.</p>}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* review rubric */}
      <Card className="mt-10 !border-brand-600/40">
        <h3 className="font-bold text-white">✅ How a project gets reviewed (and badged)</h3>
        <p className="mt-1 text-sm text-slate-400">
          No human review, no badge. A hackathon submission can be reviewed by a mentor, but participation alone never awards Verified.
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {projectsJson.review_rubric.map((r) => (
            <li key={r} className="flex items-start gap-2 rounded-xl bg-slate-950/60 px-3 py-2.5 text-sm text-slate-300">
              <span className="text-emerald-400">✓</span>
              {r}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-3">
          <LinkButton to="/hackathons" variant="secondary">
            🏁 Join a hackathon to get reviewed
          </LinkButton>
          <LinkButton to="/community" variant="ghost">
            🌐 Explore other students’ projects
          </LinkButton>
        </div>
      </Card>
    </div>
  )
}
