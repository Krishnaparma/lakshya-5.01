// Phase 6: Profile — education, skills, certificates, goals, APAAR (optional), visibility.
import { useRef, useState } from 'react'
import { useApp, profileCompletion } from '../store.jsx'
import { useLang } from '../i18n.jsx'
import { uploadImage } from '../services/storage.js'
import { Card, Pill, Button, SectionTitle, ProgressBar, VerifiedBadge, LinkButton, Empty } from '../components/ui.jsx'

const inputCls =
  'w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-brand-500'
const labelCls = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400'

export default function Profile() {
  const { state, updateProfile, user, signOut } = useApp()
  const { t } = useLang()
  const p = state.profile
  const [saved, setSaved] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const [skillInput, setSkillInput] = useState('')
  const [certInput, setCertInput] = useState('')
  const fileRef = useRef(null)

  const completion = profileCompletion(p)

  const save = (patch) => {
    updateProfile(patch)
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

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <SectionTitle
        eyebrow="Profile"
        title="Your story, your proof, your privacy"
        sub="Everything here auto-fills your resume and your match score. APAAR ID is optional and never shown publicly."
      />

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
          <div className="w-full sm:w-52">
            <ProgressBar value={completion} label={t('profile.completion')} color={completion === 100 ? 'green' : 'brand'} />
            <p className="mt-2 text-xs text-slate-500">{completion === 100 ? 'All key fields filled 🎉' : 'Complete all fields for the best resume + match accuracy.'}</p>
          </div>
        </div>
      </Card>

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
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${p.isPublic ? 'left-6' : 'left-1'}`} />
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

      {/* quick links */}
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

      {/* my projects verified status */}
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

      {saved && (
        <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xl animate-pop">
          ✓ Saved
        </div>
      )}
    </div>
  )
}
