// Hackathon page: Lakshya AI's Telegram group is the primary source for current links.
import { useApp } from '../store.jsx'
import { Card, Pill, SectionTitle, Empty } from '../components/ui.jsx'

function daysLeft(dateStr) {
  const deadline = new Date(dateStr)
  if (Number.isNaN(deadline.getTime())) return null
  return Math.ceil((deadline - Date.now()) / 864e5)
}

export default function Hackathons() {
  const { hackathons } = useApp()
  const telegram = hackathons.telegram || 'https://t.me/sankalplakshyaAi'
  const upcoming = [...(hackathons.upcoming || [])].sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
  const wins = hackathons.wins || []

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <SectionTitle
        eyebrow="Hackathons"
        title="Hackathon links, shared in one place"
        sub="Join the Lakshya AI Telegram group for current hackathon registration links, deadlines, eligibility updates, team calls and announcements."
      />

      {/* Primary action: visibly links website visitors to the Telegram group. */}
      <Card className="relative mb-8 overflow-hidden !border-cyan-500/40 !bg-gradient-to-r !from-cyan-950/80 !via-slate-900 !to-brand-950/70 !p-6 sm:!p-8">
        <div className="pointer-events-none absolute -right-10 -top-14 h-52 w-52 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-cyan-400/30 bg-cyan-400/10 text-4xl">✈️</div>
          <div className="flex-1">
            <Pill color="cyan">LAKSHYA AI · TELEGRAM</Pill>
            <h2 className="mt-2 text-xl font-extrabold text-white sm:text-2xl">All hackathon links are posted in our Telegram group</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
              Get the latest official registration link, deadline, eligibility and update for each hackathon directly from the Lakshya AI group.
            </p>
          </div>
          <a
            href={telegram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 sm:w-auto"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
              <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
            </svg>
            Join Lakshya AI Telegram
          </a>
        </div>
        <div className="relative mt-5 grid gap-2 border-t border-slate-700/70 pt-4 text-xs text-slate-400 sm:grid-cols-3">
          <span>📌 Official registration links</span>
          <span>⏰ Deadline and eligibility updates</span>
          <span>🤝 Team-finding and announcements</span>
        </div>
      </Card>

      {upcoming.length > 0 ? (
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-white">Featured hackathons</h3>
              <p className="text-sm text-slate-400">Check the Telegram group for the latest registration link and any deadline changes.</p>
            </div>
            <a href={telegram} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-cyan-300 hover:text-cyan-200">Get latest links in Telegram →</a>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((event) => {
              const remaining = daysLeft(event.deadline)
              const urgent = remaining !== null && remaining <= 14
              return (
                <Card key={event.id || event.name} className="flex flex-col transition hover:-translate-y-1 hover:border-cyan-500/50">
                  <div className="flex items-start justify-between gap-2">
                    <Pill color="cyan">{event.tag || 'Hackathon'}</Pill>
                    {remaining !== null && <Pill color={remaining <= 0 ? 'rose' : urgent ? 'amber' : 'green'}>{remaining <= 0 ? 'Deadline passed' : `${remaining} days left`}</Pill>}
                  </div>
                  <h4 className="mt-3 font-bold text-white">{event.name}</h4>
                  <dl className="mt-3 space-y-1.5 text-sm text-slate-400">
                    <div className="flex gap-2"><dt className="w-20 shrink-0 text-slate-500">Deadline</dt><dd className={urgent ? 'font-semibold text-amber-300' : 'text-slate-300'}>{event.deadline}</dd></div>
                    <div className="flex gap-2"><dt className="w-20 shrink-0 text-slate-500">Eligibility</dt><dd className="text-slate-300">{event.eligibility || 'See official details'}</dd></div>
                    {event.mode && <div className="flex gap-2"><dt className="w-20 shrink-0 text-slate-500">Format</dt><dd className="text-slate-300">{event.mode}</dd></div>}
                  </dl>
                  <a href={event.link || telegram} target="_blank" rel="noopener noreferrer" className="mt-4 rounded-xl bg-brand-600 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-500">
                    Official details / registration →
                  </a>
                </Card>
              )
            })}
          </div>
        </section>
      ) : (
        <Empty
          icon="🏁"
          title="Current registration links are shared in Telegram"
          sub="There are no dated event cards on this page right now. Join the Lakshya AI group to see the current hackathon list and official links."
          action={<a href={telegram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400">✈️ Open Telegram group</a>}
        />
      )}

      {wins.length > 0 && (
        <section className="mt-14">
          <h3 className="mb-4 text-lg font-bold text-white">🏆 Community wins</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wins.map((win) => (
              <Card key={win.id || `${win.team}-${win.event}`} className="border-emerald-600/30 bg-gradient-to-br from-emerald-700/15 to-slate-900">
                <div className="flex items-center justify-between"><Pill color="green">{win.year}</Pill><span className="text-2xl">🏆</span></div>
                <p className="mt-3 font-bold text-white">{win.result}</p>
                <p className="text-sm text-slate-300">{win.event}</p>
                <div className="mt-3 border-t border-slate-800 pt-3 text-sm"><p className="font-semibold text-brand-300">{win.team}</p><p className="text-slate-400">{win.project}</p></div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <p className="mt-10 rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs text-slate-500">
        Event information can change. Always confirm eligibility, dates and submission requirements in the Telegram announcement and on the event organiser’s official page.
      </p>
    </div>
  )
}
