// Chatbot: option-only (no typing). Static JSON answers — never guesses live.
// Flow: Menu → (Skills to Study: Field → Role → Level → Result card)
//       other menu items → result cards or redirects.
// Project mode: /chat?project=<id> → real project info → View Roadmap →
//       tappable controls → step view (Goal/What/Code+Copy/Done/Mistake) →
//       "I'm stuck" help, per-section guides, localStorage progress (Resume/Start over).
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../store.jsx'
import { useLang } from '../i18n.jsx'
import { computeMatch } from '../services/github.js'
import { Card, Pill, TrustLine, LinkButton, Button, SectionTitle } from '../components/ui.jsx'
import chatJson from '@data/chatbot.json'
import guides from '@data/project-guides.json'

function levelPlan(r, levelId) {
  const hasVerifiedSources = Array.isArray(r.source_list) && r.source_list.length > 0
  if (levelId === 'beginner') {
    return {
      title: 'Start here (Weeks 1–4)',
      items: [...r.must_have.slice(0, 4)],
      note: hasVerifiedSources ? 'Build the fundamentals before moving to tools and frameworks.' : 'Starter learning order. The job-posting source archive is not attached for this role yet.',
    }
  }
  if (levelId === 'intermediate') {
    return {
      title: 'Level up (Weeks 5–10)',
      items: [...r.must_have, ...r.good_to_have.slice(0, 3)],
      note: hasVerifiedSources ? 'Then add complementary skills found in the archived postings.' : 'Use this as a study sequence, not a frequency-ranked list.',
    }
  }
  return {
    title: 'Job-ready sprint (Weeks 6–12)',
    items: [...r.must_have, ...r.good_to_have],
    note: 'Pair every skill with a project from the list below and practise explaining your decisions.',
  }
}

/* ---------------- project guide helpers (localStorage progress) ---------------- */

const progressKey = (pid) => `lakshya_project_step_${pid}`

function loadProgress(pid) {
  try {
    const raw = localStorage.getItem(progressKey(pid))
    if (!raw) return null
    const v = JSON.parse(raw)
    return typeof v?.step === 'number' ? v : null
  } catch {
    return null
  }
}
const saveProgress = (pid, step) => {
  try { localStorage.setItem(progressKey(pid), JSON.stringify({ step })) } catch { /* ignore */ }
}
const clearProgress = (pid) => {
  try { localStorage.removeItem(progressKey(pid)) } catch { /* ignore */ }
}

const SECTION_META = {
  setup: { emoji: '⚙️', label: 'Setup & Installation' },
  folder: { emoji: '📁', label: 'Folder Structure' },
  database: { emoji: '🗄️', label: 'Database / Data Design' },
  errors: { emoji: '🐞', label: 'Common Errors & Fixes' },
  testing: { emoji: '✅', label: 'Testing Checklist' },
  deploy: { emoji: '🚀', label: 'Deploy & GitHub README' },
  resume: { emoji: '📄', label: 'Resume Bullet Points' },
  interview: { emoji: '🗣️', label: 'Interview Questions' },
}

export default function Chatbot() {
  const { state, roles: rolesData } = useApp()
  const roles = Object.fromEntries(Object.entries(rolesData).filter(([key]) => key !== 'meta'))
  const { t } = useLang()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [messages, setMessages] = useState([])
  const scrollRef = useRef(null)
  const prevCountRef = useRef(0)

  const project = params.get('project')
  const roleParam = params.get('role')

  const withId = (msg) => ({ id: Date.now() + Math.random(), ...msg })
  const push = (msg) => setMessages((m) => [...m, withId(msg)])
  // Replace everything after the projectInfo card (idempotent section/step navigation).
  const setContent = (msgs) =>
    setMessages((m) => {
      let cut = m.length
      for (let i = m.length - 1; i >= 0; i--) {
        if (m[i].type === 'projectInfo') { cut = i + 1; break }
      }
      return [...m.slice(0, cut), ...msgs.map(withId)]
    })

  /* ---------------- project mode: open / switch / reset ---------------- */

  function openProject(pid) {
    const g = guides[pid]
    if (!g) {
      // unknown or missing guide → friendly message, never blank
      setMessages([
        withId({ type: 'bot', text: `Hmm — I don't have a guide for "${pid}" in my library yet. The project list has 15 complete guides — pick one from there and I'll walk you through it.` }),
        withId({ type: 'redirect', to: '/projects', label: '← Back to Projects' }),
      ])
      return
    }
    setMessages([
      withId({ type: 'user', text: `Help me build ${g.title}` }),
      withId({ type: 'bot', text: `Great pick! 🚀 Before the roadmap, here's the real story behind ${g.title} — what it is, how it works, and what you'll walk away with.` }),
      withId({ type: 'projectInfo', pid, onViewRoadmap: (id) => viewRoadmap(id) }),
    ])
  }

  function viewRoadmap(pid, lead) {
    const g = guides[pid]
    if (!g) return
    setContent([
      ...(lead ? [{ type: 'bot', text: lead }] : [{
        type: 'bot',
        text: `Here's your ${g.roadmap.length}-step roadmap for ${g.title}. Tap any step tool below — everything is tappable, nothing to type.`,
      }]),
      { type: 'roadmap', pid },
      { type: 'options', options: roadmapControls(pid) },
    ])
  }

  function openStep(pid, index) {
    const g = guides[pid]
    if (!g) return
    const i = Math.max(0, Math.min(index, g.roadmap.length - 1))
    setContent([
      { type: 'step', pid, index: i },
      { type: 'options', options: stepControls(pid, i) },
    ])
  }

  function openStuck(pid, index) {
    const g = guides[pid]
    if (!g) return
    setContent([
      { type: 'stuck', pid, index },
      {
        type: 'options',
        options: [
          { label: '← Back to this step', onClick: () => openStep(pid, index) },
          { label: '📋 All Steps', onClick: () => viewRoadmap(pid) },
          { label: '🏠 Back to Projects', onClick: () => navigate('/projects') },
        ],
      },
    ])
  }

  function openSection(pid, key) {
    const g = guides[pid]
    if (!g || !g.sections?.[key]) return
    setContent([
      { type: 'guideSection', pid, section: key },
      {
        type: 'options',
        options: [
          { label: '🗺️ View Roadmap', onClick: () => viewRoadmap(pid) },
          ...roadmapControls(pid),
        ],
      },
    ])
  }

  function roadmapControls(pid) {
    const g = guides[pid]
    const saved = loadProgress(pid)
    const len = g.roadmap.length
    const opts = [{ label: '🚀 Start Step 1', onClick: () => openStep(pid, 0) }]
    if (saved && saved.step > 0) {
      const resumeAt = Math.min(saved.step, len - 1)
      opts.push({ label: `▶️ Resume from Step ${resumeAt + 1}`, onClick: () => openStep(pid, resumeAt) })
      opts.push({ label: '🔄 Start over', onClick: () => { clearProgress(pid); openStep(pid, 0) } })
    }
    opts.push(
      { label: `${SECTION_META.setup.emoji} ${SECTION_META.setup.label}`, onClick: () => openSection(pid, 'setup') },
      { label: `${SECTION_META.folder.emoji} ${SECTION_META.folder.label}`, onClick: () => openSection(pid, 'folder') },
      { label: `${SECTION_META.database.emoji} ${SECTION_META.database.label}`, onClick: () => openSection(pid, 'database') },
      { label: `${SECTION_META.errors.emoji} ${SECTION_META.errors.label}`, onClick: () => openSection(pid, 'errors') },
      { label: `${SECTION_META.testing.emoji} ${SECTION_META.testing.label}`, onClick: () => openSection(pid, 'testing') },
      { label: `${SECTION_META.deploy.emoji} ${SECTION_META.deploy.label}`, onClick: () => openSection(pid, 'deploy') },
      { label: `${SECTION_META.resume.emoji} ${SECTION_META.resume.label}`, onClick: () => openSection(pid, 'resume') },
      { label: `${SECTION_META.interview.emoji} ${SECTION_META.interview.label}`, onClick: () => openSection(pid, 'interview') },
      { label: '🏠 Back to Projects', onClick: () => navigate('/projects') },
    )
    return opts
  }

  function stepControls(pid, i) {
    const g = guides[pid]
    const opts = []
    if (i > 0) opts.push({ label: '← Previous Step', onClick: () => openStep(pid, i - 1) })
    if (i < g.roadmap.length - 1) {
      opts.push({
        label: 'Next Step →',
        onClick: () => { saveProgress(pid, i + 1); openStep(pid, i + 1) },
      })
    } else {
      opts.push({
        label: '🏁 Finish Roadmap',
        onClick: () => {
          saveProgress(pid, g.roadmap.length)
          viewRoadmap(pid, `🎉 You've walked all ${g.roadmap.length} steps of ${g.title} — that's the whole project. Revisit any step below, or take the resume points to your CV.`)
        },
      })
    }
    opts.push(
      { label: "🆘 I'm stuck", onClick: () => openStuck(pid, i) },
      { label: '📋 All Steps', onClick: () => viewRoadmap(pid) },
      { label: '🏠 Back to Projects', onClick: () => navigate('/projects') },
    )
    return opts
  }

  /* ---------------- mount / deep-link / project switching ---------------- */

  useEffect(() => {
    prevCountRef.current = 0
    if (project) {
      openProject(project)
    } else if (roleParam && roles[roleParam]) {
      // deep-link: /chat?role=fintech jumps straight to the result card
      setMessages([
        { type: 'bot', text: chatJson.greeting },
        { type: 'options', label: t('nav.chat'), options: menuOptions() },
        { type: 'result', role: roleParam, level: 'job_ready' },
      ])
    } else {
      setMessages([{ type: 'bot', text: chatJson.greeting }, { type: 'options', options: menuOptions() }])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, roleParam])

  // Auto-scroll to the START (top) of each newly added reply — never to the bottom.
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const count = messages.length
    const prev = prevCountRef.current
    prevCountRef.current = count
    if (count === 0) return
    let targetIndex = -1
    // project mode: always land at the start of the content right after the info card
    let infoIdx = -1
    for (let i = count - 1; i >= 0; i--) {
      if (messages[i].type === 'projectInfo') { infoIdx = i; break }
    }
    if (infoIdx !== -1) {
      targetIndex = infoIdx + 1 < count ? infoIdx + 1 : infoIdx
    } else if (count > prev) {
      targetIndex = prev === 0 ? count - 1 : prev
    }
    if (targetIndex < 0) return
    const target = el.querySelectorAll('[data-msg]')[targetIndex]
    if (!target) return
    const top = target.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop
    el.scrollTo({ top, behavior: prev === 0 ? 'auto' : 'smooth' })
  }, [messages])

  /* ---------------- option handlers ---------------- */

  function menuOptions() {
    return chatJson.menu.map((m) => ({
      label: `${m.emoji} ${m.label}`,
      hint: m.desc,
      onClick: () => onMenu(m.id),
    }))
  }

  function onMenu(id) {
    if (id === 'skills') {
      push({ type: 'bot', text: 'Which field are you studying?' })
      push({
        type: 'options',
        options: chatJson.fields.map((f) => ({
          label: `${f.emoji} ${f.label}`,
          onClick: () => onField(f),
        })),
        parent: () => resetToMenu(),
      })
      return
    }
    if (id === 'hackathons') {
      push({ type: 'bot', text: 'Opening the hackathon board — deadlines, eligibility and our Telegram group live there.' })
      push({ type: 'redirect', to: '/hackathons', label: '🏁 Go to Hackathons' })
      return
    }
    if (id === 'match') {
      push({
        type: 'bot',
        text: 'Connect your GitHub username and I’ll score your public repos against real role requirements.',
      })
      push({ type: 'redirect', to: '/match', label: '🎯 Open Profile Match' })
      return
    }
    if (id === 'projects') {
      push({ type: 'bot', text: 'Pick a role to see its project ideas — the exact types we review and badge.' })
      push({
        type: 'options',
        options: Object.entries(roles).map(([key, r]) => ({
          label: `🧱 ${r.label}`,
          onClick: () => onProjectRole(key),
        })),
      })
      return
    }
    if (id === 'interview') {
      push({ type: 'bot', text: 'Which role are you interviewing for?' })
      push({
        type: 'options',
        options: Object.entries(roles).map(([key, r]) => ({
          label: `🗣️ ${r.label}`,
          onClick: () => onInterview(key),
        })),
      })
    }
  }

  function onField(field) {
    const available = Object.entries(roles).filter(([, r]) => r.field.includes(field.id))
    push({ type: 'bot', text: `Great — ${field.label}. Which role interests you?` })
    push({
      type: 'options',
      options: available.map(([key, r]) => ({
        label: `👉 ${r.label}`,
        hint: r.blurb,
        onClick: () => onRole(key, field),
      })),
    })
  }

  function onRole(roleKey, field) {
    push({ type: 'bot', text: `Role: ${roles[roleKey].label}. What’s your current level?` })
    push({
      type: 'options',
      options: chatJson.levels.map((lv) => ({
        label: `${lv.emoji} ${lv.label}`,
        hint: lv.hint,
        onClick: () => onLevel(roleKey, field, lv),
      })),
    })
  }

  function onLevel(roleKey, field, level) {
    push({ type: 'bot', text: `Here’s your plan for ${roles[roleKey].label} — ${level.label}.` })
    push({ type: 'result', role: roleKey, level: level.id, field: field?.label })
    push({
      type: 'options',
      label: 'What next?',
      options: [
        { label: '📚 Another field/role', onClick: () => onMenu('skills') },
        { label: '🧱 Project ideas for this role', onClick: () => onProjectRole(roleKey) },
        { label: '🗣️ Interview questions', onClick: () => onInterview(roleKey) },
        { label: '🏁 Hackathons', onClick: () => onMenu('hackathons') },
        { label: '🏠 Back to menu', onClick: () => resetToMenu() },
      ],
    })
  }

  function onProjectRole(roleKey) {
    const r = roles[roleKey]
    push({ type: 'bot', text: `${r.blurb}` })
    push({
      type: 'projects',
      role: roleKey,
      items: r.projects,
      note: chatJson.project_ideas_note,
    })
    push({
      type: 'options',
      options: [
        { label: '📚 Skills for this role', onClick: () => onMenu('skills') },
        { label: '🏁 Join a hackathon', onClick: () => onMenu('hackathons') },
        { label: '🏠 Back to menu', onClick: () => resetToMenu() },
      ],
    })
  }

  function onInterview(roleKey) {
    push({ type: 'bot', text: `Practice these ${roles[roleKey].label} interview questions from the role guide:` })
    push({ type: 'interview', role: roleKey, items: roles[roleKey].interview_questions })
    push({
      type: 'options',
      options: [
        { label: '📚 Skills to study', onClick: () => onMenu('skills') },
        { label: '🧱 Project ideas', onClick: () => onMenu('projects') },
        { label: '🏠 Back to menu', onClick: () => resetToMenu() },
      ],
    })
  }

  function resetToMenu() {
    push({ type: 'bot', text: chatJson.fallback })
    push({ type: 'options', options: menuOptions() })
  }

  /* ---------------- render ---------------- */

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <SectionTitle
        eyebrow="Chatbot"
        title="Ask by tapping — no typing needed"
        sub="Answers come from cached JSON, so they are fast and never guessed live. Open a project from the Projects page to get its real info, roadmap and step-by-step guide."
      />

      <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 shadow-2xl">
        {/* header */}
        <div className="flex items-center gap-3 border-b border-slate-800 bg-slate-950/70 px-4 py-3">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-lg">
            🤖
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-white">Lakshya AI Career Assistant</p>
            <p className="text-xs text-emerald-400">● Online · answers from roles.json</p>
          </div>
          <Link to="/" className="text-xs font-medium text-slate-400 hover:text-slate-200">
            exit
          </Link>
        </div>

        {/* messages */}
        <div ref={scrollRef} className="scroll-thin h-[58vh] max-h-[560px] min-h-[380px] space-y-4 overflow-y-auto p-4">
          {messages.map((m, index) => (
            <div key={m.id ?? `initial-${index}`} data-msg>
              <Message m={m} roles={roles} state={state} guides={guides} />
            </div>
          ))}
        </div>

        <div className="border-t border-slate-800 bg-slate-950/60 px-4 py-3 text-center text-[11px] text-slate-500">
          Option-only assistant · no message input · answers cached in <code className="text-slate-400">/data</code>
        </div>
      </div>
    </div>
  )
}

/* ---------------- shared renderers ---------------- */

function CodeBlock({ lang, snippet }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="mt-2 overflow-hidden rounded-xl border border-slate-800 bg-slate-950/80">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-3 py-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{lang || 'code'}</span>
        <button
          onClick={() => {
            try {
              navigator.clipboard?.writeText(snippet)
              setCopied(true)
              setTimeout(() => setCopied(false), 1500)
            } catch { /* clipboard unavailable */ }
          }}
          className="rounded-md border border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-400 transition hover:border-brand-400 hover:text-brand-300"
        >
          {copied ? '✓ Copied' : '⧉ Copy'}
        </button>
      </div>
      <pre className="scroll-thin overflow-x-auto px-3 py-2.5 text-[11px] leading-relaxed text-emerald-200/90">{snippet}</pre>
    </div>
  )
}

function InfoSection({ emoji, title, children, defaultOpen = false }) {
  return (
    <details open={defaultOpen} className="group rounded-xl border border-slate-800 bg-slate-950/50 open:border-slate-700">
      <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-2.5 text-sm font-semibold text-slate-200 marker:hidden hover:text-white">
        <span>{emoji} {title}</span>
        <span className="text-slate-500 transition group-open:rotate-180">▾</span>
      </summary>
      <div className="border-t border-slate-800 px-3.5 py-3 text-sm leading-relaxed text-slate-300">{children}</div>
    </details>
  )
}

function BlockList({ blocks }) {
  return (
    <div className="space-y-3">
      {blocks.map((b, i) => (
        <div key={i}>
          {b.h && <p className="mb-1 text-xs font-bold uppercase tracking-wider text-brand-400">{b.h}</p>}
          {b.p && <p>{b.p}</p>}
          {b.code && <CodeBlock lang={b.code.lang} snippet={b.code.snippet} />}
        </div>
      ))}
    </div>
  )
}

function StringList({ items, ordered = false, check = false }) {
  const Tag = ordered ? 'ol' : 'ul'
  return (
    <Tag className="space-y-1.5">
      {items.map((s, i) => (
        <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
          <span className="mt-0.5 shrink-0 text-brand-400">{check ? '☑' : ordered ? `${i + 1}.` : '▸'}</span>
          <span>{s}</span>
        </li>
      ))}
    </Tag>
  )
}

/* ---------------- message renderer ---------------- */

function Message({ m, state, roles, guides }) {
  if (m.type === 'user') {
    return (
      <div className="flex justify-end animate-pop">
        <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-brand-600 px-4 py-2.5 text-sm font-medium leading-relaxed text-white shadow">
          {m.text}
        </div>
      </div>
    )
  }

  if (m.type === 'bot') {
    return (
      <div className="flex gap-2 animate-pop">
        <div className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-800 text-sm">🤖</div>
        <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-slate-800 px-4 py-2.5 text-sm leading-relaxed text-slate-200">
          {m.text}
        </div>
      </div>
    )
  }

  if (m.type === 'options') {
    return (
      <div className="flex flex-wrap gap-2 pl-9 animate-pop">
        {m.options.map((o) => (
          <button
            key={o.label}
            onClick={o.onClick}
            className="group rounded-xl border border-brand-500/40 bg-brand-500/10 px-3.5 py-2 text-left text-sm font-medium text-brand-200 transition hover:border-brand-400 hover:bg-brand-500/20"
          >
            {o.label}
            {o.hint && <span className="block text-[11px] font-normal text-slate-400 group-hover:text-slate-300">{o.hint}</span>}
          </button>
        ))}
      </div>
    )
  }

  if (m.type === 'redirect') {
    return (
      <div className="pl-9 animate-pop">
        <LinkButton to={m.to}>{m.label}</LinkButton>
      </div>
    )
  }

  /* ---------- project mode ---------- */

  if (m.type === 'projectInfo') {
    const g = guides?.[m.pid]
    if (!g) return null
    const info = g.info
    return (
      <div className="pl-9 animate-pop">
        <Card className="!border-brand-600/50 !p-4">
          {/* header */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brand-400">{g.role}</p>
              <h3 className="mt-1 text-base font-bold text-white sm:text-lg">{g.title}</h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Pill color="amber">⚠ {g.status}</Pill>
              <Pill color="brand">{g.difficulty}</Pill>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {g.tech.map((tc) => <Pill key={tc}>{tc}</Pill>)}
            <Pill color="cyan">⏱ {g.estimatedTime}</Pill>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-300">{g.summary}</p>

          {g.prerequisites?.length > 0 && (
            <div className="mt-3 rounded-xl bg-slate-950/60 p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Before you start</p>
              <StringList items={g.prerequisites} />
            </div>
          )}

          {/* real project information — expandable, NOT a wall of text */}
          <div className="mt-3 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Real project information</p>
            <InfoSection emoji="📖" title="What it is" defaultOpen>
              <p>{info.whatItIs}</p>
            </InfoSection>
            <InfoSection emoji="🎯" title="Problem it solves">
              <p>{info.problem}</p>
            </InfoSection>
            <InfoSection emoji="🔁" title="How it works">
              <ul className="space-y-1.5">
                {info.flow.map(([part, line]) => (
                  <li key={part} className="flex items-start gap-2">
                    <span className="mt-0.5 shrink-0 rounded-md bg-brand-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand-300">{part}</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </InfoSection>
            <InfoSection emoji="🧩" title="Features">
              <p className="mb-1 text-xs font-bold uppercase tracking-wider text-emerald-400">Must-have</p>
              <StringList items={info.features.must} />
              <p className="mb-1 mt-3 text-xs font-bold uppercase tracking-wider text-slate-400">Good-to-have</p>
              <StringList items={info.features.good} />
            </InfoSection>
            <InfoSection emoji="🧠" title="Key concepts">
              <div className="space-y-2.5">
                {info.concepts.map((c) => (
                  <div key={c.t} className="rounded-lg bg-slate-900/70 p-2.5">
                    <p className="text-sm font-semibold text-brand-300">{c.t}</p>
                    <p className="mt-0.5 text-sm text-slate-300">{c.d}</p>
                  </div>
                ))}
              </div>
            </InfoSection>
            <InfoSection emoji="🛠️" title="Tech stack — why each for THIS project">
              <div className="space-y-2">
                {info.stack.map((s) => (
                  <p key={s.t} className="text-sm"><span className="font-semibold text-white">{s.t}</span> — {s.d}</p>
                ))}
              </div>
            </InfoSection>
            <InfoSection emoji="🗄️" title="Data model">
              <div className="space-y-2">
                {info.data.map((d) => (
                  <div key={d.table} className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
                    <p className="text-sm font-semibold text-white">{d.table}</p>
                    <p className="mt-0.5 text-xs text-slate-400"><span className="font-semibold text-slate-300">Fields:</span> {d.fields}</p>
                    <p className="mt-1 text-xs text-slate-400"><span className="font-semibold text-slate-300">Sample:</span> {d.sample} <span className="text-amber-400/80">(sample data)</span></p>
                  </div>
                ))}
              </div>
            </InfoSection>
            <InfoSection emoji="📤" title="Final output">
              <p>{info.output}</p>
            </InfoSection>
            <InfoSection emoji="⚠️" title="Challenges + approach">
              <div className="space-y-2.5">
                {info.challenges.map((c) => (
                  <div key={c.p} className="rounded-lg bg-slate-900/70 p-2.5">
                    <p className="text-sm"><span className="font-semibold text-amber-300">Problem:</span> {c.p}</p>
                    <p className="mt-1 text-sm"><span className="font-semibold text-emerald-300">Approach:</span> {c.a}</p>
                  </div>
                ))}
              </div>
            </InfoSection>
            <InfoSection emoji="💼" title="Career value">
              <p className="text-sm"><span className="font-semibold text-white">Role:</span> {g.info.career.role}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {g.info.career.skills.map((s) => <Pill key={s} color="green">{s}</Pill>)}
              </div>
              <div className="mt-2.5 rounded-lg border border-brand-500/30 bg-brand-500/10 p-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-300">30-sec interview pitch</p>
                <p className="mt-1 text-sm italic text-slate-200">"{g.info.career.pitch}"</p>
              </div>
            </InfoSection>
          </div>

          {/* roadmap is NOT shown yet — explicit button replaces showing it immediately */}
          <button
            data-testid="view-roadmap"
            onClick={() => m.onViewRoadmap?.(m.pid)}
            className="mt-4 w-full rounded-xl bg-gradient-to-r from-brand-500 to-brand-700 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:from-brand-400 hover:to-brand-600"
          >
            🗺️ View Roadmap · {g.roadmap.length} steps →
          </button>
        </Card>
      </div>
    )
  }

  if (m.type === 'roadmap') {
    const g = guides?.[m.pid]
    if (!g) return null
    return (
      <div className="pl-9 animate-pop">
        <Card className="!p-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400">🗺️ Roadmap · {g.title}</h4>
            <Pill color="brand">{g.roadmap.length} steps</Pill>
          </div>
          <ol className="mt-3 space-y-2">
            {g.roadmap.map((s, i) => (
              <li key={s.title} className="flex gap-2.5 rounded-xl border border-slate-800 bg-slate-950/50 p-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-600 text-[11px] font-bold text-white">{i + 1}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">{s.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{s.goal}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    )
  }

  if (m.type === 'step') {
    const g = guides?.[m.pid]
    if (!g) return null
    const s = g.roadmap[m.index]
    return (
      <div className="pl-9 animate-pop">
        <Card className="!p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-400">
              Step {m.index + 1} of {g.roadmap.length}
            </p>
            <Pill color="cyan">{g.title}</Pill>
          </div>
          <h4 className="mt-1.5 text-base font-bold text-white">{s.title}</h4>

          <div className="mt-3 space-y-3 text-sm">
            <div className="rounded-xl border border-brand-500/30 bg-brand-500/10 p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-300">🎯 Goal</p>
              <p className="mt-1 text-slate-200">{s.goal}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">📝 What to do</p>
              <p className="mt-1 leading-relaxed text-slate-300">{s.what}</p>
              <CodeBlock lang={s.code?.lang} snippet={s.code?.snippet} />
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">✅ Done when…</p>
              <p className="mt-1 text-emerald-100/90">{s.doneWhen}</p>
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">⚠️ Common mistake</p>
              <p className="mt-1 text-amber-100/90">{s.mistake}</p>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  if (m.type === 'stuck') {
    const g = guides?.[m.pid]
    if (!g) return null
    const s = g.roadmap[m.index]
    return (
      <div className="pl-9 animate-pop">
        <Card className="!border-amber-500/40 !p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            🆘 Stuck on step {m.index + 1}
          </p>
          <h4 className="mt-1 text-base font-bold text-white">{s.title}</h4>

          <div className="mt-3 space-y-3 text-sm">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-rose-300">🔴 Common errors</p>
              <div className="mt-1.5 space-y-1.5">
                {s.stuck.errors.map((e, i) => (
                  <p key={i} className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-rose-100/90">{e}</p>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-300">💡 Hints (try before scrolling further)</p>
              <div className="mt-1.5"><StringList items={s.stuck.hints} /></div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">📚 Learning topics</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {s.stuck.topics.map((tp) => <Pill key={tp} color="cyan">{tp}</Pill>)}
              </div>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  if (m.type === 'guideSection') {
    const g = guides?.[m.pid]
    if (!g) return null
    const meta = SECTION_META[m.section] || { emoji: '📘', label: m.section }
    const content = g.sections?.[m.section]
    return (
      <div className="pl-9 animate-pop">
        <Card className="!p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-400">{g.title}</p>
          <h4 className="mt-1 text-base font-bold text-white">{meta.emoji} {meta.label}</h4>
          <div className="mt-3 text-sm">
            {Array.isArray(content) ? (
              content.length > 0 && typeof content[0] === 'object' && content[0] !== null && !('q' in content[0]) ? (
                <BlockList blocks={content} />
              ) : content.length > 0 && typeof content[0] === 'object' && content[0] !== null && 'q' in content[0] ? (
                <div className="space-y-2.5">
                  {content.map((qa, i) => (
                    <div key={i} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                      <p className="text-sm font-semibold text-brand-300">Q{i + 1}. {qa.q}</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{qa.a}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <StringList
                  items={content}
                  ordered={m.section === 'resume'}
                  check={m.section === 'testing'}
                />
              )
            ) : null}
          </div>
        </Card>
      </div>
    )
  }

  /* ---------- normal (career) mode ---------- */

  if (m.type === 'projects') {
    return (
      <div className="pl-9 animate-pop">
        <Card className="!p-4">
          <ul className="space-y-2">
            {m.items.map((p, i) => (
              <li key={p} className="flex items-start gap-2 text-sm text-slate-300">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-brand-500/20 text-[11px] font-bold text-brand-300">
                  {i + 1}
                </span>
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-slate-800 pt-3 text-xs text-slate-500">{m.note}</p>
          <div className="mt-3 flex gap-2">
            <LinkButton to="/projects" variant="outline" className="!py-1.5 text-xs">
              Open project library
            </LinkButton>
          </div>
        </Card>
      </div>
    )
  }

  if (m.type === 'interview') {
    return (
      <div className="pl-9 animate-pop">
        <Card className="!p-4">
          <ol className="space-y-3">
            {m.items.map((q, i) => (
              <li key={q} className="text-sm text-slate-300">
                <span className="mr-2 font-bold text-brand-400">Q{i + 1}.</span>
                {q}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    )
  }

  if (m.type === 'result') {
    const r = roles[m.role]
    if (!r) return null
    const plan = levelPlan(r, m.level)
    const match = state.profile.skills?.length ? computeMatch(r, state.profile.skills, state.projects.length) : null

    return (
      <div className="pl-9 animate-pop">
        <Card className="!border-brand-600/50 !bg-gradient-to-br !from-brand-700/20 !to-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brand-400">
                {m.field ? `${m.field} → ` : ''}
                {r.label}
              </p>
              <h3 className="mt-1 text-lg font-bold text-white">{plan.title}</h3>
            </div>
            <Pill color="green">{plan.items.length} skills</Pill>
          </div>

          <div className="mt-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">{r.source_list?.length ? 'Must-have (in ≥60% of archived postings)' : 'Core skills in this guide'}</p>
            <div className="flex flex-wrap gap-1.5">
              {r.must_have.map((s) => (
                <Pill key={s} color="brand">
                  {s}
                </Pill>
              ))}
            </div>
          </div>

          <div className="mt-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">{r.source_list?.length ? 'Good-to-have (in 20–59% of archived postings)' : 'Additional skills in this guide'}</p>
            <div className="flex flex-wrap gap-1.5">
              {r.good_to_have.map((s) => (
                <Pill key={s}>
                  {s}
                </Pill>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-slate-950/60 p-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Learning order</p>
            <ol className="mt-2 space-y-1.5">
              {plan.items.map((s, i) => (
                <li key={s} className="flex items-center gap-2 text-sm text-slate-300">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-600 text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
            <p className="mt-2 text-xs italic text-slate-500">{plan.note}</p>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-950/60 p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Project ideas</p>
              <ul className="mt-1.5 space-y-1 text-sm text-slate-300">
                {r.projects.slice(0, 3).map((p) => (
                  <li key={p}>▸ {p}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-slate-950/60 p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Free resources</p>
              <ul className="mt-1.5 space-y-1 text-sm text-slate-300">
                {r.free_resources.map((p) => (
                  <li key={p}>▸ {p}</li>
                ))}
              </ul>
            </div>
          </div>

          {match && (
            <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
              Your saved skills match <strong>{match.score}%</strong> of {r.label} requirements.
              {match.missingMust.length > 0 && <> Missing: {match.missingMust.join(', ')}.</>}
            </div>
          )}

          <TrustLine sources={r.sources} lastUpdated={r.last_updated} sourceList={r.source_list} className="mt-4" />
        </Card>
      </div>
    )
  }

  return null
}
