// Recruiter dashboard: the distinct home recruiters land on after sign-in —
// request stats, inbox, profile completeness and quick actions.
import { useEffect, useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { Card, Pill, SectionTitle, LinkButton, Empty } from '../components/ui.jsx'
import { useApp } from '../store.jsx'
import { loadPublicProfiles } from '../services/backend.js'
import { firebaseEnabled } from '../services/firebase.js'
import { RequestList } from './Discover.jsx'

function StatCard({ icon, label, value, tone }) {
  const tones = {
    brand: 'border-brand-500/30 bg-brand-500/10 text-brand-300',
    amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    green: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    cyan: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  }
  return (
    <div className={`rounded-2xl border p-4 ${tones[tone] || tones.brand}`}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider opacity-80">{label}</p>
        <span className="text-lg">{icon}</span>
      </div>
      <p className="mt-1 text-3xl font-extrabold text-white">{value}</p>
    </div>
  )
}

export default function Dashboard() {
  const { user, booted, state } = useApp()
  const [directoryCount, setDirectoryCount] = useState(null)
  const p = state.profile
  const isRec = p.role === 'recruiter'
  const sent = state.sentRequests || []
  const pending = sent.filter((r) => r.status === 'pending').length
  const accepted = sent.filter((r) => r.status === 'accepted').length
  const profileFilled = [p.name, p.org, p.position].filter(Boolean).length

  useEffect(() => {
    let alive = true
    loadPublicProfiles()
      .then((items) => { if (alive) setDirectoryCount((items || []).length) })
      .catch(() => { if (alive) setDirectoryCount(0) })
    return () => { alive = false }
  }, [])

  if (booted && user && !isRec) return <Navigate to="/profile" replace />

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <SectionTitle
        eyebrow="Recruiter"
        title={`Welcome${p.name ? ', ' + p.name.split(' ')[0] : ''} 👋`}
        sub="Your hiring corner — track connect requests, browse student talent and manage how students see you."
      />

      {!firebaseEnabled && (
        <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          The student directory becomes available after Lakshya AI Firebase services are configured.
        </div>
      )}

      {/* identity + profile completeness */}
      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-white">{p.name || 'Set up your recruiter profile'}</h3>
              <Pill color={profileFilled === 3 ? 'green' : 'amber'}>{profileFilled}/3 profile</Pill>
            </div>
            <p className="mt-1 truncate text-sm text-slate-400">
              {[p.org || 'Organisation not set', p.position || 'Position not set', p.about].filter(Boolean).join(' · ')}
            </p>
          </div>
          <LinkButton to="/profile" variant="secondary">⚙️ Edit profile</LinkButton>
        </div>
        {profileFilled < 3 && (
          <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            Students see your name, organisation and position with every connect request — fill all three for a
            professional first impression.
          </p>
        )}
      </Card>

      {/* stats */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon="🎓" label="Students available" value={directoryCount ?? '…'} tone="brand" />
        <StatCard icon="📤" label="Requests sent" value={sent.length} tone="cyan" />
        <StatCard icon="⏳" label="Pending" value={pending} tone="amber" />
        <StatCard icon="✅" label="Accepted" value={accepted} tone="green" />
      </div>

      {/* requests inbox */}
      <RequestList rows={sent} />
      {sent.length === 0 && (
        <Card className="mb-6">
          <Empty
            icon="📭"
            title="No connect requests yet"
            sub="Browse public student portfolios and send your first connect request — statuses land here."
            action={<LinkButton to="/discover">🔍 Browse students</LinkButton>}
          />
        </Card>
      )}

      {/* quick actions */}
      <div className="grid gap-4 sm:grid-cols-2">
        <LinkButton to="/discover" className="!justify-start py-5">
          🔍 Browse student talent →
        </LinkButton>
        <LinkButton to="/community" variant="secondary" className="!justify-start py-5">
          🌐 Community directory →
        </LinkButton>
      </div>

      <p className="mt-6 text-center text-xs text-slate-500">
        Need help?{' '}
        <Link to="/chat" className="font-semibold text-brand-300 hover:text-brand-200">
          Career guide
        </Link>{' '}
        is open to recruiters too.
      </p>
    </div>
  )
}
