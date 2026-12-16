import { Link } from 'react-router-dom'
import { useApp, profileCompletion } from '../store.jsx'
import { useLang } from '../i18n.jsx'
import { LinkButton, Card, Pill, SectionTitle, ProgressBar, VerifiedBadge } from '../components/ui.jsx'

const features = [
  { icon: '💬', title: 'Option-only career guide', body: 'Tap through Field → Role → Level for a cached guide, learning order, project ideas and free resources.', to: '/chat', cta: 'Open career guide' },
  { icon: '🎯', title: 'GitHub profile match', body: 'Analyse public repository signals, review skill suggestions and see a clear match against a selected role guide.', to: '/match', cta: 'Check my match' },
  { icon: '🧱', title: '15 portfolio projects', body: 'Explore role-based project briefs, add your own work and request a human review.', to: '/projects', cta: 'See projects' },
  { icon: '🏁', title: 'Hackathons via Telegram', body: 'All current registration links, deadlines and eligibility updates are shared in the Lakshya AI Telegram group.', to: '/hackathons', cta: 'Open hackathon page' },
  { icon: '📄', title: 'One-click resume', body: 'Auto-fill from your profile, see a role skill-gap box and print a clean resume to PDF.', to: '/resume', cta: 'Build resume' },
  { icon: '🌐', title: 'Community dashboard', body: 'Track progress and browse portfolios only from students who chose to make their profiles public.', to: '/community', cta: 'Open community' },
]

export default function Home() {
  const { user, state } = useApp()
  const { t } = useLang()
  const completion = profileCompletion(state.profile)

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(91,99,246,0.25),transparent)]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-14 text-center sm:px-6 sm:pt-20">
          <Pill color="brand">Lakshya AI · built for students · English + हिंदी</Pill>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl">{t('hero.tagline')}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-slate-400 sm:text-lg">{t('hero.sub')}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <LinkButton to="/chat" className="px-6 py-3 text-base">{t('hero.cta')} →</LinkButton>
            <LinkButton to="/match" variant="secondary" className="px-6 py-3 text-base">{t('hero.cta2')}</LinkButton>
          </div>
          <div className="mx-auto mt-12 grid max-w-5xl grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['5', 'career paths'],
              ['15', 'portfolio projects'],
              ['Telegram', 'hackathon links'],
              ['2–3 mo', 'planned data refresh'],
            ].map(([value, label]) => (
              <Card key={label} className="!p-4 text-center">
                <p className="text-xl font-extrabold text-brand-300 sm:text-2xl">{value}</p>
                <p className="text-xs text-slate-400">{label}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {user && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-white">Welcome back, {state.profile.name || user.name || 'student'} 👋</p>
              <p className="text-sm text-slate-400">{completion < 100 ? 'Complete your profile to improve resume details and role matching.' : 'Your profile is complete and ready to support your next application.'}</p>
            </div>
            <div className="w-full sm:w-56"><ProgressBar value={completion} label={t('profile.completion')} color={completion === 100 ? 'green' : 'brand'} /></div>
            <LinkButton to="/profile" variant="secondary">{completion < 100 ? 'Complete profile' : 'Open profile'}</LinkButton>
          </Card>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 pb-4 pt-16 sm:px-6">
        <SectionTitle
          eyebrow="The platform"
          title="Your next step, from career guide to resume"
          sub="Explore a role → choose skills to work on → build portfolio evidence → get a human review → prepare to apply."
          center
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="flex flex-col transition hover:-translate-y-1 hover:border-brand-600/60">
              <div className="mb-3 text-3xl">{feature.icon}</div>
              <h3 className="font-bold text-white">{feature.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">{feature.body}</p>
              <Link to={feature.to} className="mt-4 text-sm font-semibold text-brand-400 hover:text-brand-300">{feature.cta} →</Link>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionTitle title="Explore role guides and choose what to learn next" center />
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-brand-600/40 bg-gradient-to-br from-brand-700/40 via-slate-900 to-slate-900 p-8 text-center sm:p-12">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Ready to see where you stand?</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300 sm:text-base">Connect GitHub, compare your skills with a selected role guide and get a gap list to work through.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <LinkButton to="/match" className="px-6">Check my profile match</LinkButton>
            <LinkButton to="/resume" variant="secondary" className="px-6">Build my resume</LinkButton>
          </div>
          {state.projects.some((project) => project.verified) && <div className="mt-5 flex justify-center"><span className="flex items-center gap-2 text-sm text-emerald-300"><VerifiedBadge /> You have reviewed projects in your portfolio.</span></div>}
        </div>
      </section>
    </div>
  )
}
