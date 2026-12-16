// Phase 7: One-click resume builder — auto-filled, PDF via print, skill-gap + role match.
import { useMemo, useState } from 'react'
import { useApp, profileCompletion } from '../store.jsx'
import { useLang } from '../i18n.jsx'
import { computeMatch } from '../services/github.js'
import { Card, Pill, Button, SectionTitle, VerifiedBadge, ProgressBar, LinkButton } from '../components/ui.jsx'

export default function Resume() {
  const { state, roles: rolesData } = useApp()
  const { t } = useLang()
  const p = state.profile
  const roles = Object.fromEntries(Object.entries(rolesData).filter(([key]) => key !== 'meta'))
  const [roleKey, setRoleKey] = useState('fintech')
  const roleKeyActive = roles[roleKey] ? roleKey : Object.keys(roles)[0]

  const role = roles[roleKeyActive]
  const match = useMemo(() => computeMatch(role, p.skills || [], state.projects.length), [role, p.skills, state.projects.length])
  const completion = profileCompletion(p)

  const gap = match.missingMust.slice(0, 3).concat(match.missingGood.slice(0, 2))
  const verifiedProjects = state.projects.filter((x) => x.verified)
  const gapSentence =
    gap.length > 0
      ? `Add ${gap.join(', ')} for ${role.label} roles.`
      : `You cover every listed skill for ${role.label} — keep shipping reviewed projects.`

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="no-print">
        <SectionTitle
          eyebrow="Resume builder"
          title="One click. Clean resume. Real gaps."
          sub="Everything below is auto-filled from your Profile. Pick a target role to see your match % and a skill-gap box you can act on today."
        />

        {/* controls */}
        <Card className="mb-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
            <div className="flex-1">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Target role</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(roles).map(([key, r]) => (
                  <button
                    key={key}
                    onClick={() => setRoleKey(key)}
                    className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                      roleKeyActive === key ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <div className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl border border-slate-700 bg-slate-950 text-center">
                <div>
                  <p className="text-2xl font-extrabold text-brand-300">{match.score}%</p>
                  <p className="text-[10px] uppercase text-slate-500">vs role</p>
                </div>
              </div>
              <Button onClick={() => window.print()} className="self-center px-6 py-3" variant="success">
                ⬇ {t('resume.download')}
              </Button>
            </div>
          </div>

          {/* skill gap box */}
          <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">📄 Resume vs role match — {match.score}%</p>
            <p className="mt-1.5 text-sm font-medium text-amber-100">{gapSentence}</p>
            <div className="mt-3">
              <ProgressBar value={match.score} label={`${role.label} coverage (must ${match.mustHit}/${match.mustTotal} · good ${match.goodHit}/${match.goodTotal})`} color={match.score >= 70 ? 'green' : 'amber'} />
            </div>
          </div>

          {completion < 100 && (
            <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-slate-400">
              ⚠️ Profile is {completion}% complete — some resume sections are empty.
              <LinkButton to="/profile" variant="ghost" className="!py-1 text-xs">
                Complete profile →
              </LinkButton>
            </p>
          )}
        </Card>

        <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span>Legend:</span>
          <span className="flex items-center gap-1"><VerifiedBadge /> = reviewed project only</span>
          <span>· PDF export uses your browser’s print dialog → “Save as PDF”.</span>
        </div>
      </div>

      {/* ---------- resume sheet ---------- */}
      <div className="flex justify-center">
        <div className="print-area resume-sheet w-full max-w-[850px] rounded-2xl border border-slate-200 p-8 shadow-2xl sm:p-12">
          {/* header */}
          <header className="border-b-2 border-slate-800 pb-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{p.name || 'Your Name'}</h1>
            <p className="mt-0.5 text-sm font-medium text-slate-600">{p.headline || `${role.label} aspirant`}</p>
            <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-600">
              {p.email && <span>{p.email}</span>}
              {p.phone && <span>{p.phone}</span>}
              {p.github && <span>{p.github.replace(/^https?:\/\//, '')}</span>}
              {p.linkedin && <span>{p.linkedin.replace(/^https?:\/\//, '')}</span>}
            </p>
          </header>

          {/* summary */}
          <section className="mt-4">
            <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Summary</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {p.goals
                ? p.goals
                : `Motivated student targeting ${role.label} roles. Core strengths: ${p.skills.slice(0, 5).join(', ') || 'add skills in your profile'}. Seeking internships and entry-level opportunities.`}
            </p>
          </section>

          {/* skills */}
          <section className="mt-4">
            <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Skills</h2>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {p.skills.length === 0 ? (
                <span className="text-sm italic text-slate-400">No skills listed yet.</span>
              ) : (
                p.skills.map((s) => (
                  <span key={s} className="rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                    {s}
                  </span>
                ))
              )}
            </div>
          </section>

          {/* education */}
          <section className="mt-4">
            <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Education</h2>
            <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
              <div className="text-sm text-slate-800">
                <strong>{p.degree || 'Degree'}{p.education ? ` — ${p.education}` : ''}</strong>
                {p.college && <span className="text-slate-600"> · {p.college}</span>}
              </div>
              <div className="text-xs font-medium text-slate-600">
                {p.gradYear && <span>Graduating {p.gradYear}</span>}
                {p.cgpa && <span> · CGPA {p.cgpa}</span>}
              </div>
            </div>
          </section>

          {/* projects */}
          <section className="mt-4">
            <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Projects</h2>
            {state.projects.length === 0 ? (
              <p className="mt-1.5 text-sm italic text-slate-400">
                No projects yet — add them in the Projects page (reviewed ones earn a Verified tag).
              </p>
            ) : (
              <ul className="mt-1.5 space-y-2.5">
                {state.projects.map((proj) => (
                  <li key={proj.id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{proj.title}</span>
                      {proj.verified && <VerifiedBadge />}
                      {proj.tech?.length > 0 && (
                        <span className="text-[11px] font-medium text-slate-500">{proj.tech.join(' · ')}</span>
                      )}
                    </div>
                    <p className="text-sm leading-snug text-slate-700">{proj.desc}</p>
                    {(proj.github || proj.demo) && (
                      <p className="text-[11px] text-slate-500">
                        {proj.github && <span>{proj.github.replace(/^https?:\/\//, '')} </span>}
                        {proj.demo && <span>· {proj.demo.replace(/^https?:\/\//, '')}</span>}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* certificates */}
          {p.certificates.length > 0 && (
            <section className="mt-4">
              <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Certificates</h2>
              <ul className="mt-1.5 list-inside list-disc text-sm text-slate-700">
                {p.certificates.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </section>
          )}

          {/* hackathon wins as achievements */}
          {verifiedProjects.length > 0 && (
            <section className="mt-4">
              <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-800">Verified work</h2>
              <p className="mt-1 text-sm text-slate-700">
                {verifiedProjects.length} project(s) reviewed by mentors / hackathon panels — badges visible to recruiters on
                your public profile.
              </p>
            </section>
          )}

          <footer className="mt-6 border-t border-slate-300 pt-2 text-[10px] text-slate-400">
            Generated with Lakshya AI · role target: {role.label} · match {match.score}% · {role.source_list?.length ? `guide uses ${role.source_list.length} archived postings (${role.last_updated || 'date not listed'})` : 'role posting sources not attached'}
          </footer>
        </div>
      </div>
    </div>
  )
}
