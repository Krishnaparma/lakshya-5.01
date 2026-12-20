import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import { useApp } from './store.jsx'
import Home from './pages/Home.jsx'

const Onboarding = lazy(() => import('./components/Onboarding.jsx'))
const Chatbot = lazy(() => import('./pages/Chatbot.jsx'))
const ProfileMatch = lazy(() => import('./pages/ProfileMatch.jsx'))
const Hackathons = lazy(() => import('./pages/Hackathons.jsx'))
const Projects = lazy(() => import('./pages/Projects.jsx'))
const Profile = lazy(() => import('./pages/Profile.jsx'))
const Resume = lazy(() => import('./pages/Resume.jsx'))
const Community = lazy(() => import('./pages/Community.jsx'))
const Discover = lazy(() => import('./pages/Discover.jsx'))
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Admin = lazy(() => import('./pages/Admin.jsx'))
const Privacy = lazy(() => import('./pages/Privacy.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))

function RequireAuth({ children }) {
  const { user, booted } = useApp()
  if (!booted) return <div className="p-10 text-center text-slate-400">Loading…</div>
  if (!user) return <Navigate to="/login" replace />
  return children
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="grid min-h-[60vh] place-items-center text-slate-400">
              <div className="flex flex-col items-center gap-3">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
                Loading page…
              </div>
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/chat" element={<Chatbot />} />
            <Route path="/match" element={<ProfileMatch />} />
            <Route path="/hackathons" element={<Hackathons />} />
            <Route path="/projects" element={<Projects />} />
            <Route
              path="/profile"
              element={
                <RequireAuth>
                  <Profile />
                </RequireAuth>
              }
            />
            <Route
              path="/resume"
              element={
                <RequireAuth>
                  <Resume />
                </RequireAuth>
              }
            />
            <Route path="/community" element={<Community />} />
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <Dashboard />
                </RequireAuth>
              }
            />
            <Route
              path="/discover"
              element={
                <RequireAuth>
                  <Discover />
                </RequireAuth>
              }
            />
            <Route
              path="/admin"
              element={
                <RequireAuth>
                  <Admin />
                </RequireAuth>
              }
            />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <Suspense fallback={null}>
        <Onboarding />
      </Suspense>
    </div>
  )
}
