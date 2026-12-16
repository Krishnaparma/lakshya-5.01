// Phase 4: GitHub connect + profile match against real role requirements.
import { useMemo, useState } from 'react'
import { useApp } from '../store.jsx'
import { useLang } from '../i18n.jsx'
import { detectGithubSkills, computeMatch } from '../services/github.js'
import { Card, Pill, Button, SectionTitle, ProgressBar, Empty, TrustLine, LinkButton } from '../components/ui.jsx'

export default function ProfileMatch() {
  const { state, updateProfile, roles: rolesData } = useApp()
  const roles = Object.fromEntries(Object.entries(rolesData).filter(([key]) => key !== 'meta'))
  const { t } = useLang()
  const [username, setUsername] = useState(() => (state.profile.github || '').replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/$/, ''))
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [selectedRole, setSelectedRole] = useState('fintech')
  const [editing, setEditing] = useState(false)
  const [draftSkills, setDraftSkills] = useState([])

  const fetchUser = async (e) => {
    e?.preventDefault()
    if (!username.trim()) return
    setBusy(true)
    setError('')
    try {
      const res = await detectGithubSkills(username)
      setData(res)
      // merge detected skills into a draft the user confirms
      const merged = [...new Set([...(state.profile.skills || []), ...res.detected])]
      setDraftSkills(merged)
      updateProfile({ github: `https://github.com/${res.username}`, name: state.profile.name || res.name, avatar: res.avatar })
    } catch (err) {
      setError(err.message)
      setData(null)
    } finally {
      setBusy(false)
    }
  }

  const match = useMemo(
    () => computeMatch(roles[selectedRole], state.profile.skills || [], data?.stats.projectRepos || 0),
    [selectedRole, state.profile.skills, data?.stats.projectRepos]
  )

  const toggleSkill = (s) => {
    setDraftSkills((list) => (list.includes(s) ? list.filter((x) => x !== s) : [...list, s]))
  }

  const confirmSkills = () => {
    updateProfile({ skills: draftSkills })
    setEditing(false)
  }

  const allSkills = useMemo(() => {
    const r = roles[selectedRole]
    const detected = new Set(data?.detected || [])
    const list = [...new Set([...r.must_have, ...r.good_to_have])]
    // plus anything detected that's relevant to add manually
    return list
      .map((s) => ({ skill: s, inRole: true, likely: detected.has(s) }))
      .concat(
        (data?.detected || [])
          .filter((d) => !list.includes(d))
          .map((d) => ({ skill: d, inRole: false, likely: true }))
      )
  }, [selectedRole, data])

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <SectionTitle
        eyebrow="Profile match"
        title="Connect GitHub. Compare your skills with a role guide."
        sub="We fetch public repository signals, suggest skills and calculate a transparent match. Confirm or edit every detected skill before saving it."
      />

      {/* GitHub connect */}
      <Card className="mb-6">
        <form onSubmit={fetchUser} className="flex flex-col gap-3 sm:flex-row">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3">
            <span className="text-slate-500">github.com/</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="your-username"
              className="w-full bg-transparent py-3 text-sm text-slate-200 outline-none"
            />
          </div>
          <Button disabled={busy} className="sm:px-6">
            {busy ? 'Fetching public repos…' : '🔍 Analyse my GitHub'}
          </Button>
        </form>
        {error && <p className="mt-3 text-sm text-rose-400">{error}</p>}
        <p className="mt-3 text-xs text-slate-500">
          Only public data is read (api.github.com/users/…). No tokens needed for personal use; add
          VITE_GITHUB_TOKEN to .env to raise rate limits. GitHub OAuth login can be enabled via Firebase.
        </p>
      </Card>

      {!data ? (
        <Empty
          icon="🐙"
          title="No GitHub analysed yet"
          sub="Enter your username above — or keep scrolling to review your manually saved skills."
          action={
            state.profile.skills?.length ? (
              <div className="flex flex-wrap justify-center gap-1.5">
                {state.profile.skills.map((s) => (
                  <Pill key={s} color="brand">
                    {s}
                  </Pill>
                ))}
              </div>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* left: GitHub snapshot */}
          <div className="space-y-4 lg:col-span-2">
            <Card>
              <div className="flex items-center gap-3">
                <img src={data.avatar} alt="" className="h-14 w-14 rounded-full border border-slate-700" />
                <div className="min-w-0">
                  <p className="truncate font-bold text-white">{data.name}</p>
                  <a
                    href={`https://github.com/${data.username}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-brand-400 hover:text-brand-300"
                  >
                    @{data.username}
                  </a>
                  {data.bio && <p className="truncate text-xs text-slate-400">{data.bio}</p>}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  [data.publicRepos, 'repos'],
                  [data.followers, 'followers'],
                  [data.stats.recent90d, 'active 90d'],
                ].map(([n, l]) => (
                  <div key={l} className="rounded-xl bg-slate-950/70 py-2">
                    <p className="text-lg font-bold text-brand-300">{n}</p>
                    <p className="text-[11px] text-slate-500">{l}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Languages in your repos</p>
              <div className="space-y-2">
                {data.topLanguages.length === 0 && <p className="text-sm text-slate-500">No languages detected.</p>}
                {data.topLanguages.map((l) => {
                  const max = data.topLanguages[0]?.repos || 1
                  return (
                    <div key={l.language} className="flex items-center gap-2 text-sm">
                      <span className="w-24 shrink-0 text-slate-300">{l.language}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                        <div className="h-full rounded-full bg-brand-500" style={{ width: `${(l.repos / max) * 100}%` }} />
                      </div>
                      <span className="w-8 text-right text-xs text-slate-500">{l.repos}</span>
                    </div>
                  )
                })}
              </div>
            </Card>

            <Card>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Recent repos</p>
              <div className="space-y-2">
                {data.repos.slice(0, 6).map((r) => (
                  <a
                    key={r.name}
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl bg-slate-950/60 px-3 py-2 hover:bg-slate-800/70"
                  >
                    <p className="truncate text-sm font-medium text-slate-200">{r.name}</p>
                    <p className="truncate text-xs text-slate-500">{r.desc || '—'}</p>
                  </a>
                ))}
              </div>
            </Card>
          </div>

          {/* right: match */}
          <div className="space-y-4 lg:col-span-3">
            <Card>
              <div className="flex flex-wrap gap-2">
                {Object.entries(roles).map(([key, r]) => (
                  <button
                    key={key}
                    onClick={() => setSelectedRole(key)}
                    className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                      selectedRole === key
                        ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/25'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="relative grid h-28 w-28 shrink-0 place-items-center">
                  <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#1e293b" strokeWidth="10" />
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke={match.score >= 70 ? '#10b981' : match.score >= 40 ? '#f59e0b' : '#5b63f6'}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${(match.score / 100) * 264} 264`}
                      className="transition-all duration-700"
                    />
                  </svg>
                  <div className="absolute text-center">
                    <p className="text-2xl font-extrabold text-white">{match.score}%</p>
                    <p className="text-[10px] uppercase tracking-wide text-slate-500">match</p>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-lg font-bold text-white">
                    You match {match.score}% of {roles[selectedRole].label} requirements.
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Formula: (must-have matched ÷ total) × 70% + (good-to-have matched ÷ total) × 30% + project bonus.
                    {data.stats.projectRepos > 0 && ` Current bonus: +${match.projectBonus}% from up to ${data.stats.projectRepos} project-like repos (1 point each, capped at 5).`}
                  </p>
                  <div className="mt-3 flex gap-4 text-xs text-slate-400">
                    <span>
                      Must-have: <strong className="text-emerald-400">{match.mustHit}/{match.mustTotal}</strong>
                    </span>
                    <span>
                      Good-to-have: <strong className="text-cyan-400">{match.goodHit}/{match.goodTotal}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-rose-300">Missing (must-have)</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {match.missingMust.length === 0 ? (
                      <Pill color="green">Nothing — all covered 🎉</Pill>
                    ) : (
                      match.missingMust.map((s) => (
                        <Pill key={s} color="rose">
                          {s}
                        </Pill>
                      ))
                    )}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300">Missing (good-to-have)</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {match.missingGood.length === 0 ? (
                      <Pill color="green">All covered 🎉</Pill>
                    ) : (
                      match.missingGood.map((s) => (
                        <Pill key={s} color="amber">
                          {s}
                        </Pill>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <TrustLine sources={roles[selectedRole].sources} lastUpdated={roles[selectedRole].last_updated} sourceList={roles[selectedRole].source_list} className="mt-4" />
            </Card>

            {/* detected skills — confirm / edit */}
            <Card>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-white">Skills detected from your repos</h3>
                  <p className="text-xs text-slate-500">Auto-detection is approximate — confirm or edit before we save.</p>
                </div>
                {!editing ? (
                  <Button variant="secondary" onClick={() => { setDraftSkills([...new Set([...(state.profile.skills || []), ...(data?.detected || [])])]); setEditing(true) }}>
                    {t('common.edit')}
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => setEditing(false)}>
                      {t('common.cancel')}
                    </Button>
                    <Button variant="success" onClick={confirmSkills}>
                      ✓ {t('common.save')}
                    </Button>
                  </div>
                )}
              </div>

              {editing ? (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                    Role skills ({roles[selectedRole].label}) — tap to toggle
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {allSkills.map(({ skill, inRole, likely }) => (
                      <button
                        key={skill}
                        onClick={() => toggleSkill(skill)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          draftSkills.some((s) => s.toLowerCase() === skill.toLowerCase())
                            ? 'border-brand-400 bg-brand-500/20 text-brand-200'
                            : 'border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-500'
                        }`}
                      >
                        {skill}
                        {likely && !draftSkills.some((s) => s.toLowerCase() === skill.toLowerCase()) && ' 👁'}
                        {!inRole && ' ·other'}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">👁 = likely detected from your GitHub · 🎯 ticked skills are saved to your profile</p>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(state.profile.skills || []).length === 0 ? (
                    <p className="text-sm text-slate-500">No skills saved yet — analyse GitHub or add them in Profile.</p>
                  ) : (
                    state.profile.skills.map((s) => (
                      <Pill key={s} color="brand">
                        {s}
                      </Pill>
                    ))
                  )}
                </div>
              )}

              <div className="mt-4 rounded-xl bg-slate-950/60 p-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Detected evidence</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {data.detected.length === 0 ? (
                    <span className="text-sm text-slate-500">No strong signals — push more READMEs and topics.</span>
                  ) : (
                    data.detected.map((s) => (
                      <Pill key={s} color="cyan">
                        {s}
                      </Pill>
                    ))
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {data.topics.map((tp) => (
                    <span key={tp} className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-500">
                      #{tp}
                    </span>
                  ))}
                </div>
              </div>
            </Card>

            <div className="flex flex-wrap gap-3">
              <LinkButton to="/chat" variant="secondary">
                💬 Ask the chatbot what to study next
              </LinkButton>
              <LinkButton to="/resume" variant="outline">
                📄 See this on my resume
              </LinkButton>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
