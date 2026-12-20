// Phase 6: Profile — education, skills, certificates, goals, APAAR (optional), visibility.
import { useEffect, useRef, useState } from 'react'
import { useApp, profileCompletion } from '../store.jsx'
import { useLang } from '../i18n.jsx'
import { uploadImage } from '../services/storage.js'
import { updateSentRequestState } from '../services/backend.js'
import { RecruiterSettings } from './Discover.jsx'
import { Card, Pill, Button, SectionTitle, ProgressBar, VerifiedBadge, LinkButton, Empty } from '../components/ui.jsx'

const inputCls =
  'w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500'
const labelCls = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400'

// Accepts "octocat", "github.com/octocat", "https://github.com/octocat/" → "octocat"
function parseGithubUsername(raw) {
  const v = String(raw || '').trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '')
  const m = v.match(/^(?:github\.com\/)?([A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)\/?$/)
  return m ? m[1] : null
}

export default function Profile() {
  const { state, patch, updateProfile, addProject, user, signOut } = useApp()
  const { t } = useLang()
  const p = state.profile
  const isRec = p.role === 'recruiter'
  const pendingRequests = state.connectRequests || []
  const connections = state.connections || []
  const [saved, setSaved] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const [skillInput, setSkillInput] = useState('')
  const [certInput, setCertInput] = useState('')
  const fileRef = useRef(null)

  // auto-fill from social
  const [ghUser, setGhUser] = useState('')
  const [liUser, setLiUser] = useState('')
  const [fetching, setFetching] = useState(false)
  const [autoMsg, setAutoMsg] = useState(null) // { kind: 'ok' | 'err', text }
  const [addRepos, setAddRepos] = useState(true)

  // Pre-fill the auto-fill inputs from whatever is already saved.
  useEffect(() => {
    if (!ghUser && p.github) {
      const u = parseGithubUsername(p.github)
      if (u) setGhUser(u)
    }
    if (!liUser && p.linkedin) setLiUser(p.linkedin)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.github, p.linkedin])

  const completion = profileCompletion(p)

  const save = (patch) => {
    updateProfile(patch)
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  // Student accepts/declines a recruiter's connect request.
  const respondToRequest = async (req, accept) => {
    patch((s) => {
      const remaining = (s.connectRequests || []).filter((r) => r.id !== req.id)
      const connections = accept
        ? [
            {
              withUid: req.fromUid,
              withName: req.fromName,
              withOrg: req.fromOrg || '',
              withPosition: req.fromPosition || '',
              withEmail: req.fromEmail || '',
              at: new Date().toISOString(),
            },
            ...(s.connections || []),
          ]
        : s.connections || []
      return { ...s, connectRequests: remaining, connections }
    })
    try {
      if (accept) {
        await updateSentRequestState(req.fromUid, req.id, {
          status: 'accepted',
          email: p.email || user?.email || '',
        })
      } else {
        await updateSentRequestState(req.fromUid, req.id, { status: 'declined' })
      }
    } catch {
      /* status sync is best-effort; the student's own inbox already updated */
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  const addSkill = (e) => {
    e.preventDefault()
    const v = skillInput.trim()
    if (!v) return
    if (!p.skills.some((s) => s.toLowerCase() === v.toLowerCase())) save({ skills: [...p.skills, v] })
    setSkillInput('')
  }

  const addCert = (e) => {
    e.preventDefault()
    const v = certInput.trim()
    if (!v) return
    if (!p.certificates.some((s) => s.toLowerCase() === v.toLowerCase())) save({ certificates: [...p.certificates, v] })
    setCertInput('')
  }

  const uploadAvatar = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarError('')
    setAvatarBusy(true)
    try {
      const url = await uploadImage(file, `users/${user.uid}/avatar-${Date.now()}`)
      save({ avatar: url })
    } catch (err) {
      setAvatarError(err.message || 'Could not upload photo.')
    } finally {
      setAvatarBusy(false)
      e.target.value = ''
    }
  }

  // Enter inside a single-line field (outside the skill/cert forms) moves
  // focus to the next field instead of doing nothing. Forms keep their
  // native submit (Enter still adds a skill / certificate).
  const enterNext = (e) => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.target.form) return
    const root = e.currentTarget
    const fields = Array.from(
      root.querySelectorAll(
        'input:not([type="file"]):not([type="hidden"]):not([disabled]), textarea:not([disabled])'
      )
    ).filter((el) => el.offsetParent !== null)
    const i = fields.indexOf(e.target)
    if (i === -1) return
    e.preventDefault()
    const next = fields[i + 1]
    if (next) {
      next.focus()
      if (next.tagName === 'INPUT' && typeof next.select === 'function') next.select()
    }
  }

  // Pull public GitHub data (profile + repos) and fill EMPTY profile fields.
  // Nothing the user already typed is overwritten; skills are merged.
  const fetchGithub = async (e) => {
    e?.preventDefault?.()
    if (fetching) return
    const username = parseGithubUsername(ghUser)
    if (!username) {
      setAutoMsg({ kind: 'err', text: 'Enter a valid GitHub username — e.g. octocat or github.com/octocat.' })
      return
    }
    setFetching(true)
    setAutoMsg(null)
    try {
      const headers = import.meta.env.VITE_GITHUB_TOKEN
        ? { Authorization: `Bearer ${import.meta.env.VITE_GITHUB_TOKEN}` }
        : undefined
      const [uRes, rRes] = await Promise.all([
        fetch(`https://api.github.com/users/${username}`, { headers }),
        fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, { headers }),
      ])
      if (uRes.status === 404) throw new Error('GitHub user not found — check the spelling.')
      if (uRes.status === 403 || uRes.status === 429) {
        throw new Error('GitHub rate limit reached (60 requests/hr per IP). Try again in a while.')
      }
      if (!uRes.ok) throw new Error(`GitHub responded ${uRes.status} — try again.`)
      const gh = await uRes.json()
      const repos = rRes.ok ? await rRes.json() : []

      // language frequency across the user's OWN repos (forks excluded)
      const counts = {}
      for (const r of repos) {
        if (!r.fork && r.language) counts[r.language] = (counts[r.language] || 0) + 1
      }
      const langs = Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([l]) => l)

      // fill-empty merge — never overwrites what the user typed
      const patch = {}
      const filled = []
      if (!p.name && (gh.name || gh.login)) { patch.name = gh.name || gh.login; filled.push('name') }
      if (!p.headline && gh.bio) { patch.headline = gh.bio; filled.push('headline') }
      if (!p.email && gh.email) { patch.email = gh.email; filled.push('email') }
      if (!p.avatar && gh.avatar_url) { patch.avatar = gh.avatar_url; filled.push('photo') }
      if (!p.linkedin && gh.blog && /linkedin\.com/i.test(gh.blog)) {
        patch.linkedin = /^https?:\/\//i.test(gh.blog) ? gh.blog : `https://${gh.blog}`
        filled.push('LinkedIn link')
      }
      const canonical = `https://github.com/${gh.login}`
      if (p.github !== canonical) { patch.github = canonical; filled.push('GitHub link') }

      const skills = [...p.skills]
      const added = langs.filter((l) => !skills.some((s) => s.toLowerCase() === l.toLowerCase()))
      if (added.length) {
        patch.skills = [...skills, ...added]
        filled.push(`${added.length} skill${added.length > 1 ? 's' : ''} (${added.join(', ')})`)
      }

      if (Object.keys(patch).length) save(patch)

      // optionally add recent repos as portfolio projects (deduped by github url)
      let projCount = 0
      if (addRepos) {
        const seen = new Set(state.projects.map((x) => String(x.github || '').replace(/\/$/, '').toLowerCase()))
        const picks = repos.filter((r) => !r.fork && r.description).slice(0, 3)
        for (const r of picks) {
          const url = String(r.html_url || '').replace(/\/$/, '').toLowerCase()
          if (!url || seen.has(url)) continue
          addProject({
            title: r.name,
            desc: r.description,
            tech: r.language ? [r.language] : [],
            github: r.html_url,
            demo: r.homepage || '',
            screenshot: '',
          })
          seen.add(url)
          projCount += 1
        }
      }

      const parts = []
      if (filled.length) parts.push(`filled ${filled.join(', ')}`)
      if (projCount) parts.push(`added ${projCount} repo project${projCount > 1 ? 's' : ''}`)
      setAutoMsg({
        kind: 'ok',
        text: parts.length
          ? `✓ GitHub @${gh.login} — ${parts.join(' · ')}.`
          : `✓ GitHub @${gh.login} connected — your profile already has this info, nothing overwritten.`,
      })
    } catch (err) {
      setAutoMsg({ kind: 'err', text: err.message || 'Could not reach GitHub — check your connection.' })
    } finally {
      setFetching(false)
    }
  }

  // LinkedIn has no public profile API (login-walled) — store a normalised link.
  const saveLinkedin = (e) => {
    e.preventDefault()
    const v = liUser.trim()
    if (!v) {
      setAutoMsg({ kind: 'err', text: 'Enter your LinkedIn username or profile URL.' })
      return
    }
    let url = v
    if (!/^https?:\/\//i.test(v)) {
      url = /^linkedin\.com\//i.test(v) ? `https://${v}` : `https://linkedin.com/in/${v.replace(/^\/+/, '')}`
    }
    save({ linkedin: url })
    setAutoMsg({
      kind: 'ok',
      text: '✓ LinkedIn link saved. LinkedIn profiles are login-walled, so only the link is stored — add the rest manually.',
    })
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6" onKeyDown={enterNext}>
      <SectionTitle
        eyebrow={isRec ? 'Recruiter' : 'Profile'}
        title={isRec ? 'Your recruiter profile' : 'Your story, your proof, your privacy'}
        sub={
          isRec
            ? 'Shown to students whenever you send a connect request from Discover.'
            : 'Everything here auto-fills your resume and your match score. APAAR ID is optional and never shown publicly.'
        }
      />

      {/* recruiter connect requests inbox (students) */}
      {!isRec && (
        <Card className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-white">📨 Recruiter requests</h3>
            {pendingRequests.length > 0 ? (
              <Pill color="amber">{pendingRequests.length} pending</Pill>
            ) : (
              <Pill color="cyan">{p.isPublic ? 'Discoverable' : 'Profile private'}</Pill>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {p.isPublic
              ? 'Recruiters find you in Discover and can send a connect request. Your email stays hidden until you accept.'
              : 'Your profile is private — recruiters can’t see you. Turn on public visibility below to appear in Discover.'}
          </p>
          {pendingRequests.map((req) => (
            <div key={req.id} className="mt-3 rounded-xl border border-slate-700 bg-slate-950/60 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-white">
                  {req.fromName}
                  {req.fromOrg && <span className="font-normal text-slate-400"> · {req.fromOrg}</span>}
                  {req.fromPosition && <span className="font-normal text-slate-500"> · {req.fromPosition}</span>}
                </p>
                <Pill color="amber">New</Pill>
              </div>
              {req.message && <p className="mt-1.5 text-sm italic text-slate-300">“{req.message}”</p>}
              {req.fromEmail && (
                <p className="mt-1 text-xs text-slate-500">Reply-to: {req.fromEmail}</p>
              )}
              <div className="mt-3 flex gap-2">
                <Button onClick={() => respondToRequest(req, true)}>✓ Accept & share my email</Button>
                <Button variant="ghost" onClick={() => respondToRequest(req, false)}>Decline</Button>
              </div>
            </div>
          ))}
          {connections.length > 0 && (
            <div className="mt-4 border-t border-slate-800 pt-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Connected recruiters</p>
              <div className="mt-2 space-y-1.5">
                {connections.map((c) => (
                  <div key={`${c.withUid}-${c.at}`} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-emerald-300">✓ {c.withName}</span>
                    {c.withOrg && <span className="text-slate-400">· {c.withOrg}</span>}
                    {c.withEmail && (
                      <a href={`mailto:${c.withEmail}`} className="text-xs font-semibold text-brand-300 hover:text-brand-200">
                        {c.withEmail} ↗
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* header card */}
      <Card className="mb-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative">
            <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-2xl border border-slate-700 bg-slate-800 text-2xl font-bold text-brand-300">
              {p.avatar ? <img src={p.avatar} alt="" className="h-full w-full object-cover" /> : (p.name || 'S').slice(0, 1).toUpperCase()}
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={avatarBusy}
              className="absolute -bottom-2 -right-2 grid h-8 w-8 place-items-center rounded-full border border-slate-600 bg-slate-900 text-sm hover:border-brand-500 disabled:opacity-60"
              title={avatarBusy ? 'Uploading…' : 'Upload photo'}
            >
              {avatarBusy ? '…' : '📷'}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={uploadAvatar} />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-white">{p.name || 'Your name'}</h2>
            <p className="text-sm text-slate-400">{p.headline || 'Add a headline — e.g. “Final-year CSE student · Data Science”'}</p>
            {avatarError && <p className="mt-1 text-xs text-rose-400">{avatarError}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {p.github && (
                <a href={p.github} target="_blank" rel="noreferrer" className="text-xs font-semibold text-brand-400 hover:text-brand-300">
                  GitHub ↗
                </a>
              )}
              {p.linkedin && (
                <a href={p.linkedin} target="_blank" rel="noreferrer" className="text-xs font-semibold text-brand-400 hover:text-brand-300">
                  LinkedIn ↗
                </a>
              )}
            </div>
          </div>
          {!isRec && (
            <div className="w-full sm:w-52">
              <ProgressBar value={completion} label={t('profile.completion')} color={completion === 100 ? 'green' : 'brand'} />
              <p className="mt-2 text-xs text-slate-500">{completion === 100 ? 'All key fields filled 🎉' : 'Complete all fields for the best resume + match accuracy.'}</p>
            </div>
          )}
        </div>
      </Card>

      {/* recruiter identity (recruiters only) */}
      {isRec && <RecruiterSettings />}

      {/* auto-fill from social */}
      {!isRec && (
      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-white">⚡ Auto-fill from social</h3>
          <Pill color="cyan">GitHub public API · no password needed</Pill>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Drop your GitHub username and we pull your name, bio, photo, email and top repo languages as skills —
          <strong className="text-slate-400"> only into empty fields</strong>, nothing you typed is overwritten.
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <form onSubmit={fetchGithub} className="flex gap-2">
            <input
              className={inputCls}
              value={ghUser}
              onChange={(e) => setGhUser(e.target.value)}
              placeholder="GitHub username or URL"
              autoComplete="off"
              aria-label="GitHub username"
            />
            <Button type="submit" disabled={fetching} className="shrink-0">
              {fetching ? '⏳ Fetching…' : '⚡ Fetch'}
            </Button>
          </form>
          <form onSubmit={saveLinkedin} className="flex gap-2">
            <input
              className={inputCls}
              value={liUser}
              onChange={(e) => setLiUser(e.target.value)}
              placeholder="LinkedIn username or URL"
              autoComplete="off"
              aria-label="LinkedIn username"
            />
            <Button type="submit" variant="secondary" className="shrink-0">
              Save link
            </Button>
          </form>
        </div>

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-slate-400">
          <input
            type="checkbox"
            checked={addRepos}
            onChange={(e) => setAddRepos(e.target.checked)}
            className="h-4 w-4 rounded border-slate-600 bg-slate-950 accent-brand-500"
          />
          Also add my 3 most recent public repos (with a description) to Projects
        </label>

        {autoMsg && (
          <div
            role="status"
            className={`mt-3 rounded-xl border px-3 py-2 text-sm ${
              autoMsg.kind === 'ok'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {autoMsg.text}
          </div>
        )}
        <p className="mt-2 text-[11px] text-slate-500">
          LinkedIn note: LinkedIn doesn't allow public profile reads, so only your LinkedIn link is saved — the rest
          stays manual.
        </p>
      </Card>
      )}

      {!isRec && (
      <div className="grid gap-6 lg:grid-cols-2">
        {/* left column */}
        <div className="space-y-6">
          <Card>
            <h3 className="mb-4 font-bold text-white">🎓 Education</h3>
            <div className="grid gap-3">
              <div>
                <label className={labelCls}>School / College</label>
                <input className={inputCls} value={p.college} onChange={(e) => updateProfile({ college: e.target.value })} onBlur={() => setSaved(true)} placeholder="e.g. VJTI Mumbai" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Degree</label>
                  <input className={inputCls} value={p.degree} onChange={(e) => updateProfile({ degree: e.target.value })} placeholder="B.Tech" />
                </div>
                <div>
                  <label className={labelCls}>Branch / Education</label>
                  <input className={inputCls} value={p.education} onChange={(e) => updateProfile({ education: e.target.value })} placeholder="CSE" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Grad year</label>
                  <input className={inputCls} value={p.gradYear} onChange={(e) => updateProfile({ gradYear: e.target.value })} placeholder="2027" />
                </div>
                <div>
                  <label className={labelCls}>CGPA / %</label>
                  <input className={inputCls} value={p.cgpa} onChange={(e) => updateProfile({ cgpa: e.target.value })} placeholder="8.4" />
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="mb-4 font-bold text-white">🧠 Skills</h3>
            <div className="flex flex-wrap gap-1.5">
              {p.skills.length === 0 && <span className="text-sm text-slate-500">No skills yet — analyse GitHub in Profile Match or add below.</span>}
              {p.skills.map((s) => (
                <button key={s} onClick={() => save({ skills: p.skills.filter((x) => x !== s) })} title="Remove">
                  <Pill color="brand">{s} ✕</Pill>
                </button>
              ))}
            </div>
            <form onSubmit={addSkill} className="mt-3 flex gap-2">
              <input className={inputCls} value={skillInput} onChange={(e) => setSkillInput(e.target.value)} placeholder="Add a skill… e.g. SQL" />
              <Button type="submit">Add</Button>
            </form>
            <p className="mt-2 text-[11px] text-slate-500">Tip: run Profile Match first — detected skills appear there for one-tap confirmation.</p>
          </Card>

          <Card>
            <h3 className="mb-4 font-bold text-white">📜 Certificates</h3>
            <div className="flex flex-wrap gap-1.5">
              {p.certificates.length === 0 && <span className="text-sm text-slate-500">None added yet.</span>}
              {p.certificates.map((s) => (
                <button key={s} onClick={() => save({ certificates: p.certificates.filter((x) => x !== s) })} title="Remove">
                  <Pill color="green">{s} ✕</Pill>
                </button>
              ))}
            </div>
            <form onSubmit={addCert} className="mt-3 flex gap-2">
              <input className={inputCls} value={certInput} onChange={(e) => setCertInput(e.target.value)} placeholder="e.g. Google Data Analytics" />
              <Button type="submit">Add</Button>
            </form>
          </Card>
        </div>

        {/* right column */}
        <div className="space-y-6">
          <Card>
            <h3 className="mb-4 font-bold text-white">👤 Basics</h3>
            <div className="grid gap-3">
              <div>
                <label className={labelCls}>Full name</label>
                <input className={inputCls} value={p.name} onChange={(e) => updateProfile({ name: e.target.value })} placeholder="Your name" />
              </div>
              <div>
                <label className={labelCls}>Headline</label>
                <input className={inputCls} value={p.headline} onChange={(e) => updateProfile({ headline: e.target.value })} placeholder="Final-year student · Data Science" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Email</label>
                  <input className={inputCls} value={p.email} onChange={(e) => updateProfile({ email: e.target.value })} placeholder="you@college.edu" />
                </div>
                <div>
                  <label className={labelCls}>Phone</label>
                  <input className={inputCls} value={p.phone} onChange={(e) => updateProfile({ phone: e.target.value })} placeholder="+91 …" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>GitHub link</label>
                  <input className={inputCls} value={p.github} onChange={(e) => updateProfile({ github: e.target.value })} placeholder="https://github.com/you" />
                </div>
                <div>
                  <label className={labelCls}>LinkedIn</label>
                  <input className={inputCls} value={p.linkedin} onChange={(e) => updateProfile({ linkedin: e.target.value })} placeholder="https://linkedin.com/in/you" />
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="mb-4 font-bold text-white">🎯 Learning goals</h3>
            <textarea
              rows={4}
              className={inputCls}
              value={p.goals}
              onChange={(e) => updateProfile({ goals: e.target.value })}
              placeholder="e.g. Become job-ready in Data Science by June — finish SQL, Power BI portfolio, 2 reviewed projects."
            />
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white">🆔 APAAR ID <span className="text-xs font-normal text-slate-500">(optional)</span></h3>
              <Pill color="amber">Private</Pill>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Stored securely (Firestore / local only) — never included in your public profile, resume exports are yours to share.
            </p>
            <input
              className={`${inputCls} mt-3`}
              value={p.apaar}
              onChange={(e) => updateProfile({ apaar: e.target.value })}
              placeholder="APAAR / ABC ID"
              autoComplete="off"
            />
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-white">{p.isPublic ? t('profile.public') : t('profile.private')}</h3>
                <p className="text-xs text-slate-500">
                  {p.isPublic ? 'Other students can find you in the Community dashboard.' : 'Only you can see your profile details.'}
                </p>
              </div>
              <button
                onClick={() => save({ isPublic: !p.isPublic })}
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${p.isPublic ? 'bg-emerald-500' : 'bg-slate-700'}`}
                aria-label="Toggle public profile"
              >
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-[#ffffff] transition-all ${p.isPublic ? 'left-6' : 'left-1'}`} />
              </button>
            </div>
            <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-500">
              Signed in as <strong className="text-slate-400">{user?.email}</strong> ·{' '}
              <button onClick={signOut} className="text-rose-400 hover:text-rose-300">
                {t('nav.logout')}
              </button>
            </div>
          </Card>
        </div>
      </div>
      )}

      {/* quick links */}
      {!isRec && (
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <LinkButton to="/resume" variant="secondary" className="!justify-start py-4">
          📄 Build my resume →
        </LinkButton>
        <LinkButton to="/match" variant="secondary" className="!justify-start py-4">
          🎯 Check role match →
        </LinkButton>
        <LinkButton to="/projects" variant="secondary" className="!justify-start py-4">
          🧱 Add a project →
        </LinkButton>
      </div>
      )}

      {/* my projects verified status */}
      {!isRec && (
      <div className="mt-10">
        <h3 className="mb-4 text-lg font-bold text-white">My projects & review status</h3>
        {state.projects.length === 0 ? (
          <Empty icon="🧱" title="No projects added" sub="Add projects in the Projects page — verified ones will show here." action={<LinkButton to="/projects">Open Projects</LinkButton>} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {state.projects.map((p2) => (
              <Card key={p2.id} className="!p-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-semibold text-white">{p2.title}</h4>
                  {p2.verified ? <VerifiedBadge /> : <Pill color="amber">No review yet</Pill>}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-slate-400">{p2.desc}</p>
              </Card>
            ))}
          </div>
        )}
      </div>
      )}

      {saved && (
        <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xl animate-pop">
          ✓ Saved
        </div>
      )}
    </div>
  )
}
