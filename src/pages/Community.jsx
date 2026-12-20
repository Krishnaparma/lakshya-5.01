// Community directory: displays only student portfolios explicitly shared to Firestore.
import { useEffect, useMemo, useState } from 'react'
import { LinkButton, Card, Pill, Button, SectionTitle, ProgressBar, VerifiedBadge, Empty } from '../components/ui.jsx'
import { useApp, profileCompletion } from '../store.jsx'
import { useLang } from '../i18n.jsx'
import { loadPublicProfiles } from '../services/backend.js'
import { firebaseEnabled } from '../services/firebase.js'

export default function Community() {
  const { state, user } = useApp()
  const { t } = useLang()
  const isRec = state.profile.role === 'recruiter'
  const [tab, setTab] = useState(() => (state.profile.role === 'recruiter' ? 'activity' : 'explore'))
  const sentRows = state.sentRequests || []
  const pendingRows = sentRows.filter((r) => r.status === 'pending').length
  const acceptedRows = sentRows.filter((r) => r.status === 'accepted').length
  const [profiles, setProfiles] = useState([])
  const [loadingProfiles, setLoadingProfiles] = useState(true)
  const [copied, setCopied] = useState(false)
  const completion = profileCompletion(state.profile)
  const verifiedCount = state.projects.filter((project) => project.verified).length

  useEffect(() => {
    let active = true
    loadPublicProfiles()
      .then((items) => { if (active) setProfiles(items) })
      .finally(() => { if (active) setLoadingProfiles(false) })
    return () => { active = false }
  }, [])

  const feed = useMemo(() => profiles, [profiles])

  const shareAchievement = async () => {
    if (!user) return
    const skills = (state.profile.skills || []).slice(0, 3).join(', ') || 'my next career goal'
    const text = `🚀 I'm ${completion}% job-ready with Lakshya AI — ${state.projects.length} projects, ${verifiedCount} verified, focusing on ${skills}! #LakshyaAI`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      prompt('Copy your achievement:', text)
    }
  }

  // Recruiters get hiring-focused tabs; students keep progress/achievements.
  const tabs = isRec
    ? [
        { id: 'activity', label: '📊 My activity' },
        { id: 'explore', label: '🌐 Explore students' },
        { id: 'guide', label: '🧑‍💼 Recruiter guide' },
      ]
    : [
        { id: 'progress', label: '📈 My progress' },
        { id: 'explore', label: '🌐 Explore students' },
        { id: 'share', label: '📣 Share achievements' },
      ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <SectionTitle
        eyebrow="Community"
        title={isRec ? 'Discover, connect, hire respectfully' : 'Grow together, in public or private'}
        sub={
          isRec
            ? 'Your corner to track connect requests, browse student talent and hire with respect for their privacy.'
            : 'The directory shows only portfolios that students choose to share. Private contact details and APAAR / ABC ID are never included.'
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === item.id ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/25' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'progress' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <h3 className="mb-4 font-bold text-white">Your Lakshya AI progress</h3>
            <div className="space-y-4">
              <ProgressBar value={user ? completion : 0} label={t('profile.completion')} color={completion === 100 ? 'green' : 'brand'} />
              <ProgressBar value={user ? Math.min(100, Math.round((state.projects.length / 5) * 100)) : 0} label="Projects added (goal: 5 first)" color="brand" />
              <ProgressBar value={user ? Math.min(100, Math.round((verifiedCount / 3) * 100)) : 0} label="Projects reviewed (goal: 3)" color="green" />
              <ProgressBar value={user && state.profile.github ? 100 : 0} label="GitHub profile added" color="amber" />
              <ProgressBar value={state.tutorialDone ? 100 : 0} label="Onboarding tour" color="amber" />
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              {[[state.projects.length, 'projects'], [verifiedCount, 'reviewed'], [(state.profile.skills || []).length, 'skills']].map(([count, label]) => (
                <div key={label} className="rounded-xl bg-slate-950/70 py-3"><p className="text-xl font-extrabold text-brand-300">{user ? count : 0}</p><p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p></div>
              ))}
            </div>
            {!user && <LinkButton to="/login" className="mt-4">Sign in to save your progress</LinkButton>}
          </Card>

          <Card>
            <h3 className="mb-3 font-bold text-white">Profile visibility</h3>
            <p className="text-sm text-slate-400">
              {user ? (state.profile.isPublic
                ? <>Your portfolio is set to <strong className="text-emerald-400">public</strong> and is eligible for the student directory.</>
                : <>Your portfolio is <strong className="text-slate-200">private</strong> and will not appear in the directory.</>)
                : 'Sign in and choose public or private from your Profile page.'}
            </p>
            <LinkButton to={user ? '/profile' : '/login'} variant="secondary" className="mt-4 w-full">{user ? 'Manage profile visibility' : 'Sign in'}</LinkButton>
            <div className="mt-5 border-t border-slate-800 pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Next milestone</p>
              <p className="mt-1 text-sm text-slate-300">
                {!user ? 'Sign in to save a profile and track your work.' : completion < 100 ? 'Finish your profile to improve resume details.' : verifiedCount < 3 ? 'Request a human review for your portfolio projects.' : 'Your profile is ready to support your next application.'}
              </p>
            </div>
          </Card>
        </div>
      )}

      {tab === 'explore' && (
        <>
          {!firebaseEnabled && (
            <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
              The public student directory becomes available after Lakshya AI Firebase services are configured.
            </div>
          )}
          {loadingProfiles ? (
            <div className="py-12 text-center text-sm text-slate-400">Loading shared portfolios…</div>
          ) : feed.length === 0 ? (
            <Empty
              icon="🌱"
              title="No public student portfolios yet"
              sub="When students choose to make their portfolios public, their projects and skills will appear here. You can set your preference in Profile."
              action={<LinkButton to={user ? '/profile' : '/login'} variant="secondary">{user ? 'Set profile visibility' : 'Sign in'}</LinkButton>}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {feed.map((student) => (
                <Card key={student.id} className="flex flex-col">
                  <div className="flex items-start gap-3">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500/40 to-slate-800 text-lg font-bold text-brand-200">{(student.name || 'L').slice(0, 1).toUpperCase()}</div>
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate font-bold text-white">{student.name}</h4>
                      <p className="truncate text-sm text-slate-400">{student.headline}</p>
                      {student.college && <p className="truncate text-xs text-slate-500">{student.college}</p>}
                    </div>
                    <Pill color="green">Public</Pill>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">{(student.skills || []).map((skill) => <Pill key={skill} color="cyan">{skill}</Pill>)}</div>
                  {(student.github || (student.projects || []).length > 0) && (
                    <div className="mt-3 space-y-2">
                      {student.github && <a href={student.github} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand-300 hover:text-brand-200">GitHub profile ↗</a>}
                      {(student.projects || []).map((project) => (
                        <div key={project.id || project.title} className="rounded-xl bg-slate-950/60 px-3 py-2">
                          <div className="flex flex-wrap items-center gap-2"><p className="font-medium text-slate-200">{project.title}</p>{project.verified && <VerifiedBadge />}</div>
                          <p className="mt-1 text-xs text-slate-400">{project.desc}</p>
                          <div className="mt-2 flex flex-wrap gap-1">{(project.tech || []).map((tech) => <Pill key={tech}>{tech}</Pill>)}</div>
                          <div className="mt-2 flex gap-3 text-xs">
                            {project.github && <a href={project.github} target="_blank" rel="noopener noreferrer" className="text-brand-300">GitHub ↗</a>}
                            {project.preview && <a href={project.preview} target="_blank" rel="noopener noreferrer" className="text-brand-300">Preview ↗</a>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'activity' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <h3 className="mb-1 font-bold text-white">Your hiring activity</h3>
            <p className="text-sm text-slate-400">Live snapshot of your connect requests and the student directory.</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                [sentRows.length, '📤 Sent', 'text-brand-300'],
                [pendingRows, '⏳ Pending', 'text-amber-300'],
                [acceptedRows, '✅ Accepted', 'text-emerald-300'],
                [profiles.length, '🎓 Students', 'text-cyan-300'],
              ].map(([value, label, color]) => (
                <div key={label} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-center">
                  <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
                  <p className="mt-0.5 text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
                </div>
              ))}
            </div>
            <h3 className="mt-6 mb-3 font-bold text-white">How hiring works here</h3>
            <ol className="space-y-2.5">
              {[
                ['🔍', 'Discover', 'Directory me college, CGPA, skills aur projects dekho — search & CGPA sort se shortlist.'],
                ['🤝', 'Connect', 'Personal message ke saath request bhejo — aapka recruiter profile (name, org, position) saath jaata hai.'],
                ['✅', 'Accept', 'Student khud decide karta hai — uske baad hi uska email aapke paas aata hai.'],
                ['💼', 'Reach out', 'Email par professional baat karo — internship, hiring ya collaboration.'],
              ].map(([icon, title, desc], i) => (
                <li key={title} className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-3">
                  <span className="text-lg">{icon}</span>
                  <div>
                    <p className="text-sm font-semibold text-slate-200">{i + 1}. {title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <div className="space-y-4">
            <Card>
              <h3 className="mb-3 font-bold text-white">Recruiter profile</h3>
              <div className="space-y-1.5 text-sm text-slate-300">
                <p>👤 {state.profile.name || 'Name not set'}</p>
                <p>🏢 {state.profile.org || 'Organisation not set'}</p>
                <p>💼 {state.profile.position || 'Position not set'}</p>
              </div>
              <LinkButton to="/profile" variant="secondary" className="mt-4 w-full">⚙️ Edit profile</LinkButton>
            </Card>
            <Card>
              <h3 className="mb-2 font-bold text-white">Next step</h3>
              <p className="text-sm text-slate-400">Directory browse karo aur apna pehla connect request bhejo.</p>
              <LinkButton to="/discover" className="mt-4 w-full">🔍 Open Discover</LinkButton>
            </Card>
          </div>
        </div>
      )}

      {tab === 'guide' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h3 className="mb-3 font-bold text-white">🧑‍💼 Recruiter guide</h3>
            <ul className="space-y-3">
              {[
                ['🎯', 'Pehle apna profile complete karo', 'Name, organisation aur position — incomplete requests students ignore kar dete hain.'],
                ['✍️', 'Personal message likho', 'Sirf "hi" bhejne wali generic request ka response rate bahut kam hota hai.'],
                ['🏅', 'Verified badge ko value do', 'Verified = project human review se pass hua — shortlist me pehle rakho.'],
                ['🔎', 'Directory se pehle shortlist', 'College, CGPA, skills aur projects dikhte hain — filter karo, phir connect.'],
                ['📩', 'Email sirf accept ke baad', 'Student Accept dabaye tabhi contact aata hai — uske hi baad outreach karo.'],
                ['🙏', 'Data ka respect karo', 'Bulk copy/scraping na karein — har student apna data control karta hai.'],
              ].map(([icon, title, desc]) => (
                <li key={title} className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-3">
                  <span className="text-lg">{icon}</span>
                  <div>
                    <p className="text-sm font-semibold text-slate-200">{title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h3 className="mb-3 font-bold text-white">🛡️ What students control</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>✓ Profile kabhi bhi <strong className="text-emerald-300">public ⇄ private</strong> toggle kar sakte hain.</li>
              <li>✓ <strong className="text-white">Email sirf tab</strong> milta hai jab wo Accept kare — pehle kabhi nahi.</li>
              <li>✓ <strong className="text-white">Phone aur APAAR ID</strong> kabhi directory me nahi aate.</li>
              <li>✓ College, degree aur <strong className="text-white">CGPA</strong> default me dikhte hain (naye accounts) — students ko apni mehnat yahin dikhani hoti hai.</li>
              <li>✓ Connect request ka message sirf us student ko dikhta hai jise bheja gaya hai.</li>
            </ul>
            <LinkButton to="/privacy" variant="secondary" className="mt-4 w-full">Read full privacy policy</LinkButton>
          </Card>
        </div>
      )}

      {tab === 'share' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h3 className="font-bold text-white">Share your progress</h3>
            <p className="mt-1 text-sm text-slate-400">Copy a post for LinkedIn or WhatsApp. It includes only your progress counts and selected skills.</p>
            <div className="mt-4 rounded-2xl border border-brand-600/40 bg-brand-700/15 p-4 text-sm leading-relaxed text-slate-200">
              🚀 I’m {user ? completion : 0}% job-ready with Lakshya AI — {user ? state.projects.length : 0} projects, {user ? verifiedCount : 0} reviewed, focusing on {(state.profile.skills || []).slice(0, 3).join(', ') || 'my next career goal'}! #LakshyaAI
            </div>
            <Button className="mt-4" onClick={shareAchievement} disabled={!user}>{copied ? '✓ Copied to clipboard' : user ? '📋 Copy achievement post' : 'Sign in to share your progress'}</Button>
          </Card>

          <Card>
            <h3 className="font-bold text-white">Progress milestones</h3>
            <ul className="mt-3 space-y-2.5">
              {[
                ['Profile complete', user && completion === 100, 'Fill in the key resume details'],
                ['First project', user && state.projects.length >= 1, 'Add your first portfolio project'],
                ['Reviewed builder', user && verifiedCount >= 1, 'A project passed human review'],
                ['Hackathon achievement', user && state.hackathonWins.length > 0, 'Add a confirmed hackathon win'],
                ['Skill collection', user && (state.profile.skills || []).length >= 8, 'Confirm at least eight skills'],
              ].map(([label, achieved, hint]) => (
                <li key={label} className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${achieved ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-slate-800 bg-slate-950/50'}`}>
                  <span className="text-xl">{achieved ? '🏅' : '○'}</span><div><p className={`text-sm font-semibold ${achieved ? 'text-emerald-300' : 'text-slate-400'}`}>{label}</p><p className="text-xs text-slate-500">{hint}</p></div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </div>
  )
}
