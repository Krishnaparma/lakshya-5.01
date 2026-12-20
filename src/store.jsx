// App state: authentication, private profile, project portfolio and tutorial flag.
// Account data is stored in the signed-in user's Firestore document; no pretend/local accounts.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { LangProvider } from './i18n.jsx'
import * as backend from './services/backend'
import rolesJson from '@data/roles.json'
import hackathonsJson from '@data/hackathons.json'

const AppContext = createContext(null)

const DEFAULT_PROFILE = {
  name: '',
  email: '',
  headline: '',
  education: '',
  degree: '',
  college: '',
  gradYear: '',
  cgpa: '',
  school: '',
  skills: [],
  certificates: [],
  goals: '',
  github: '',
  linkedin: '',
  phone: '',
  apaar: '', // optional APAAR / ABC ID; private account data only
  isPublic: true, // new students join the directory by default; toggle off anytime
  avatar: '',
  org: '', // recruiter: organisation name
  position: '', // recruiter: designation
  about: '', // recruiter: short about note
}

const DEFAULT_STATE = {
  tutorialDone: false,
  profile: DEFAULT_PROFILE,
  projects: [],
  feedback: [],
  verified: [],
  hackathonWins: [],
  connectRequests: [], // students: pending recruiter connect requests
  sentRequests: [], // recruiters: status of requests they sent
}

function initialState() {
  return {
    ...DEFAULT_STATE,
    tutorialDone: localStorage.getItem('cc_tutorial_done') === '1',
  }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null)
  const [state, setState] = useState(initialState)
  const [booted, setBooted] = useState(false)
  const [adminConfig, setAdminConfig] = useState({ roles: null, hackathons: null })
  const saveTimer = useRef(null)

  // Public role/hackathon overrides are readable without signing in; writes require an admin claim.
  useEffect(() => {
    let alive = true
    backend.loadAdminConfig().then((config) => {
      if (alive) setAdminConfig((current) => ({ ...current, ...(config || {}) }))
    })
    return () => { alive = false }
  }, [])

  // Load the signed-in account. Guest state is intentionally not saved as a fake account.
  useEffect(() => {
    let alive = true
    const unsubscribe = backend.onAuth(async (nextUser) => {
      if (!alive) return
      setUser(nextUser)
      if (nextUser) {
        const saved = await backend.loadState(nextUser.uid)
        const tutorialWasDone = Boolean(
          saved?.tutorialDone ||
          localStorage.getItem(`cc_tutorial_done_${nextUser.uid}`) === '1' ||
          localStorage.getItem('cc_tutorial_done') === '1'
        )
        if (!alive) return
        localStorage.setItem(`cc_tutorial_done_${nextUser.uid}`, tutorialWasDone ? '1' : '0')
        setState({
          ...DEFAULT_STATE,
          ...(saved || {}),
          tutorialDone: tutorialWasDone,
          profile: {
            ...DEFAULT_PROFILE,
            ...(saved?.profile || {}),
            name: saved?.profile?.name || nextUser.name || '',
            email: saved?.profile?.email || nextUser.email || '',
            avatar: saved?.profile?.avatar || nextUser.photo || '',
          },
        })
      } else {
        setState(initialState())
      }
      setBooted(true)
    })
    return () => {
      alive = false
      unsubscribe?.()
    }
  }, [])

  // Debounced private Firestore persistence for authenticated users.
  useEffect(() => {
    if (!booted || !user) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      backend.saveState(user.uid, state).catch((error) => {
        console.error('Could not save account data.', error)
      })
    }, 400)
    return () => clearTimeout(saveTimer.current)
  }, [state, booted, user])

  const patch = useCallback((fn) => setState((s) => (typeof fn === 'function' ? fn(s) : { ...s, ...fn })), [])
  const updateProfile = useCallback((profilePatch) => patch((s) => ({ ...s, profile: { ...s.profile, ...profilePatch } })), [patch])

  const updateAdminConfig = useCallback(async (configPatch) => {
    await backend.saveAdminConfig(configPatch)
    setAdminConfig((current) => ({ ...current, ...configPatch }))
  }, [])

  const completeTutorial = useCallback(() => {
    setState((s) => ({ ...s, tutorialDone: true }))
    localStorage.setItem('cc_tutorial_done', '1')
    if (user?.uid) localStorage.setItem(`cc_tutorial_done_${user.uid}`, '1')
  }, [user])

  const addProject = useCallback((project) => {
    if (!user) return
    patch((s) => ({
      ...s,
      projects: [{ id: 'u' + Date.now(), createdAt: new Date().toISOString(), verified: false, reviewRequested: false, ...project }, ...s.projects],
    }))
  }, [patch, user])

  const updateProject = useCallback((id, projectPatch) => {
    if (!user) return
    patch((s) => ({ ...s, projects: s.projects.map((project) => project.id === id ? { ...project, ...projectPatch } : project) }))
  }, [patch, user])

  const removeProject = useCallback((id) => {
    if (!user) return
    patch((s) => ({ ...s, projects: s.projects.filter((project) => project.id !== id) }))
  }, [patch, user])

  const addFeedback = useCallback((feedback) => {
    if (!user) return
    patch((s) => ({ ...s, feedback: [{ id: Date.now(), at: new Date().toISOString(), ...feedback }, ...s.feedback] }))
  }, [patch, user])

  const signOut = useCallback(async () => {
    await backend.signOut()
    setUser(null)
    setState(initialState())
  }, [])

  const value = useMemo(() => ({
    user,
    booted,
    state,
    patch,
    updateProfile,
    updateAdminConfig,
    adminConfig,
    completeTutorial,
    addProject,
    updateProject,
    removeProject,
    addFeedback,
    signOut,
    roles: adminConfig.roles || rolesJson,
    hackathons: adminConfig.hackathons || hackathonsJson,
  }), [user, booted, state, adminConfig, patch, updateProfile, updateAdminConfig, completeTutorial, addProject, updateProject, removeProject, addFeedback, signOut])

  return (
    <AppContext.Provider value={value}>
      <LangProvider>{children}</LangProvider>
    </AppContext.Provider>
  )
}

export function useApp() {
  return useContext(AppContext)
}

/** Profile completion 0-100 across fields used in a student's resume. */
export function profileCompletion(profile) {
  const checks = [
    profile.name,
    profile.headline,
    profile.education || profile.degree,
    profile.college,
    profile.cgpa,
    profile.skills?.length >= 3,
    profile.certificates?.length,
    profile.goals,
    profile.github,
    profile.email,
  ]
  return Math.round((checks.filter(Boolean).length / checks.length) * 100)
}
