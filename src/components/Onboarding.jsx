import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../store.jsx'
import { useLang } from '../i18n.jsx'

const TELEGRAM_URL = 'https://t.me/sankalplakshyaAi'
const REPLAY_EVENT = 'lakshya:replay-tour'
const TOUR_NAME_KEY = 'lakshya_tour_name'
const TOUR_GOAL_KEY = 'lakshya_tour_goal'
const TOUR_MUTE_KEY = 'lakshya_tour_muted'
const MISSION_STORAGE_KEY = 'lakshya_career_missions'
const PROOF_BADGE_KEY = 'lakshya_tour_proof_builder'

const ROLES = [
  { id: 'fintech', icon: '💳', name: 'FinTech', skills: ['Python', 'SQL', 'REST APIs', 'Payments'] },
  { id: 'data-science', icon: '📊', name: 'Data Science', skills: ['Python', 'SQL', 'Statistics', 'Pandas'] },
  { id: 'game-dev', icon: '🎮', name: 'Game Dev', skills: ['C#', 'Unity / Unreal', '3D Math', 'Gameplay'] },
]

const MISSIONS = [
  { id: 'career', icon: '🧭', label: 'Pata nahi kaunsa career lun', routes: ['chatbot'], preview: 'chatbot' },
  { id: 'portfolio', icon: '🧱', label: 'Apna kaam dikhane ki jagah chahiye', routes: ['profile', 'projects'], preview: 'portfolio' },
  { id: 'resume', icon: '📄', label: 'Resume banana nahi aata', routes: ['resume'], preview: 'resume' },
  { id: 'community', icon: '🌐', label: 'Dusre students se seekhna hai', routes: ['community'], preview: 'community' },
]

const MISSION_PATH = [
  { id: 'chatbot', icon: '💬', label: 'Chatbot' },
  { id: 'profile', icon: '👤', label: 'Profile' },
  { id: 'projects', icon: '🧱', label: 'Projects' },
  { id: 'resume', icon: '📄', label: 'Resume' },
  { id: 'community', icon: '🌐', label: 'Community' },
]

function safeGet(key, fallback = '') {
  try {
    return window.localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

function safeSet(key, value) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // The tour remains usable when storage is blocked by the browser.
  }
}

function getStoredMissions(profileMissions = []) {
  try {
    const stored = safeGet(MISSION_STORAGE_KEY, '')
    const parsed = stored ? JSON.parse(stored) : profileMissions
    return Array.isArray(parsed) ? parsed.filter((id) => MISSIONS.some((mission) => mission.id === id)) : []
  } catch {
    return Array.isArray(profileMissions) ? profileMissions.filter((id) => MISSIONS.some((mission) => mission.id === id)) : []
  }
}

function ConfettiCanvas({ burstKey, power, reducedMotion }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!burstKey || reducedMotion || typeof window === 'undefined') return undefined
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return undefined

    const width = window.innerWidth
    const height = window.innerHeight
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    context.setTransform(ratio, 0, 0, ratio, 0, 0)

    const colors = ['#8b82ff', '#38d9c5', '#f8c35b', '#ff7f9c', '#e8efff']
    const count = Math.round(45 * Math.max(0.5, Math.min(power || 1, 1.6)))
    const particles = Array.from({ length: count }, () => ({
      x: width * (0.35 + Math.random() * 0.3),
      y: height * (0.28 + Math.random() * 0.18),
      vx: (Math.random() - 0.5) * (5 + power * 2),
      vy: -Math.random() * (4 + power * 2) - 1,
      gravity: 0.11 + Math.random() * 0.08,
      size: 3 + Math.random() * 4,
      spin: (Math.random() - 0.5) * 0.22,
      angle: Math.random() * Math.PI,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
    }))

    let frame = 0
    let animationFrame = 0
    const draw = () => {
      context.clearRect(0, 0, width, height)
      for (const particle of particles) {
        particle.x += particle.vx
        particle.y += particle.vy
        particle.vy += particle.gravity
        particle.angle += particle.spin
        particle.alpha = Math.max(0, 1 - frame / 95)
        context.save()
        context.globalAlpha = particle.alpha
        context.translate(particle.x, particle.y)
        context.rotate(particle.angle)
        context.fillStyle = particle.color
        context.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 1.7)
        context.restore()
      }
      frame += 1
      if (frame < 95) animationFrame = window.requestAnimationFrame(draw)
      else context.clearRect(0, 0, width, height)
    }
    animationFrame = window.requestAnimationFrame(draw)

    return () => {
      window.cancelAnimationFrame(animationFrame)
      context.clearRect(0, 0, width, height)
    }
  }, [burstKey, power, reducedMotion])

  return <canvas ref={canvasRef} className="la-confetti-canvas" aria-hidden="true" />
}

export default function Onboarding() {
  const { state, user, booted, updateProfile, completeTutorial } = useApp()
  const { lang } = useLang()
  const navigate = useNavigate()
  const isHindi = lang === 'hi'

  const copy = isHindi ? {
    skip: 'छोड़ें',
    mute: 'आवाज़ बंद करें',
    unmute: 'आवाज़ चालू करें',
    progress: 'प्रगति',
    xp: 'XP',
    welcomeTitle: 'अपनी करियर यात्रा शुरू करें',
    welcomeSub: 'एक छोटा-सा गेम, फिर आपका अगला कदम साफ़।',
    nameLabel: 'आपका नाम',
    namePlaceholder: 'जैसे, Aisha',
    goalLabel: 'अभी आपका लक्ष्य क्या है?',
    greeting: 'आपसे मिलकर खुशी हुई',
    start: 'चलो शुरू करें',
    careerTitle: 'एक करियर दिशा चुनें',
    careerSub: 'किसी एक कार्ड को टैप करें और उसके skill chips देखें।',
    skillPreview: 'इस role guide में शामिल skills',
    matchPreview: 'मैच मीटर · सिर्फ़ टूर प्रीव्यू',
    continue: 'अगला चरण',
    projectsTitle: 'Recruiter ki nazar se',
    projectsSub: 'Example: recruiter ke paas 200 resumes aur har resume ke liye sirf 6 seconds.',
    recruiterQuestion: 'Kise bulayega?',
    resumeA: 'Resume A',
    resumeASkills: 'Skills: Python, SQL, React',
    noProof: 'Proof nahi dikhaya',
    resumeB: 'Resume B',
    resumeBProof: '3 live projects + Hackathon certificate',
    recruiterReveal: 'Recruiter skills nahi, proof dekhta hai.',
    roadmapTitle: '15-project roadmap',
    roadmapLine: 'Industry me ~15 solid projects = portfolio jo khud bolta hai.',
    stageBasics: 'Basics',
    stageProjects: 'Real-world projects',
    stageReady: 'Job-ready portfolio',
    problemLine: 'Projects banaye, par recruiter ko bharosa kaise dilaoge?',
    flowTitle: 'Example flow',
    flowNote: 'Certificate aur real verification organizer ya human review ke baad hi milte hain.',
    example: 'Example',
    telegramTitle: 'Lakshya AI Telegram community',
    telegramSub: 'Hackathon links, team updates aur announcements ke liye group join karo.',
    joinTelegram: 'Telegram Join Karo',
    later: 'Baad me',
    proofBadge: 'Proof Builder',
    proofBadgeNote: 'Tutorial reward only — real project verification nahi.',
    tourTitle: 'Apna mission chuno',
    tourSub: 'Abhi tumhari sabse badi problem kya hai?',
    finishMissions: 'Mission set karo',
    missionCount: 'selected missions',
    missionSaved: 'Mission set — choices save ho gayi hain.',
    demo: 'Demo',
    finaleTitle: 'Level Up!',
    finaleSub: 'आपका mini resume तैयार हो रहा है।',
    resumeTitle: 'आपका mini resume',
    badge: 'Career Explorer',
    badgeNote: 'टूर बैज · Verified project badge नहीं',
    cta: 'Apna pehla career match dekho',
    skipTitle: 'टूर छोड़ना चाहते हैं?',
    skipText: 'Skip karne par XP aur badge miss ho jayega. Pakka?',
    keepGoing: 'टूर जारी रखें',
    skipAnyway: 'हाँ, छोड़ें',
    skipAria: 'Onboarding टूर छोड़ें',
    goalJob: 'नौकरी',
    goalStudies: 'उच्च शिक्षा',
    goalUnsure: 'अभी तय नहीं',
    roleSelected: 'चुना गया',
    selectRole: 'Role चुनें',
    tourBadgeHint: 'यह गेमिफाइड onboarding badge है; यह वास्तविक career qualification नहीं है।',
    welcomeSaved: 'नाम और लक्ष्य इस डिवाइस पर सेव होंगे; sign in होने पर profile में भी सेव होंगे।',
  } : {
    skip: 'Skip',
    mute: 'Mute sounds',
    unmute: 'Unmute sounds',
    progress: 'Progress',
    xp: 'XP',
    welcomeTitle: 'Start your career journey',
    welcomeSub: 'A tiny game to make your next step clearer.',
    nameLabel: 'Your name',
    namePlaceholder: 'e.g. Aisha',
    goalLabel: 'What is your goal right now?',
    greeting: 'Nice to meet you',
    start: 'Let’s begin',
    careerTitle: 'Pick a career direction',
    careerSub: 'Tap a card to reveal its skill chips.',
    skillPreview: 'Skills inside this role guide',
    matchPreview: 'Match meter · tour preview only',
    continue: 'Continue',
    projectsTitle: 'Recruiter ki nazar se',
    projectsSub: 'Example: recruiter ke paas 200 resumes aur har resume ke liye sirf 6 seconds.',
    recruiterQuestion: 'Kise bulayega?',
    resumeA: 'Resume A',
    resumeASkills: 'Skills: Python, SQL, React',
    noProof: 'No proof shown',
    resumeB: 'Resume B',
    resumeBProof: '3 live projects + Hackathon certificate',
    recruiterReveal: 'Recruiter skills nahi, proof dekhta hai.',
    roadmapTitle: '15-project roadmap',
    roadmapLine: 'Industry me ~15 solid projects = portfolio jo khud bolta hai.',
    stageBasics: 'Basics',
    stageProjects: 'Real-world projects',
    stageReady: 'Job-ready portfolio',
    problemLine: 'Projects banaye, par recruiter ko bharosa kaise dilaoge?',
    flowTitle: 'Example flow',
    flowNote: 'Certificates and real verification come only from an organizer or human review.',
    example: 'Example',
    telegramTitle: 'Lakshya AI Telegram community',
    telegramSub: 'Join for hackathon links, team updates and announcements.',
    joinTelegram: 'Telegram Join Karo',
    later: 'Baad me',
    proofBadge: 'Proof Builder',
    proofBadgeNote: 'Tutorial reward only — not real project verification.',
    tourTitle: 'Apna mission chuno',
    tourSub: 'Abhi tumhari sabse badi problem kya hai?',
    finishMissions: 'Mission set karo',
    missionCount: 'selected missions',
    missionSaved: 'Mission set — your choices are saved.',
    demo: 'Demo',
    finaleTitle: 'Level Up!',
    finaleSub: 'Your mini resume is typing itself.',
    resumeTitle: 'Your mini resume',
    badge: 'Career Explorer',
    badgeNote: 'Tour badge · not a Verified project badge',
    cta: 'Apna pehla career match dekho',
    skipTitle: 'Skip the tour?',
    skipText: 'Skip karne par XP aur badge miss ho jayega. Pakka?',
    keepGoing: 'Keep exploring',
    skipAnyway: 'Yes, skip',
    skipAria: 'Skip onboarding tour',
    goalJob: 'Job',
    goalStudies: 'Higher studies',
    goalUnsure: 'Not sure',
    roleSelected: 'Selected',
    selectRole: 'Select role',
    tourBadgeHint: 'This is a gamified onboarding badge, not a real career qualification.',
    welcomeSaved: 'Name and goal save on this device; when signed in, they also save to your profile.',
  }

  const [step, setStep] = useState(1)
  const [visible, setVisible] = useState(false)
  const [name, setName] = useState(() => safeGet(TOUR_NAME_KEY, state.profile?.name || ''))
  const [goal, setGoal] = useState(() => safeGet(TOUR_GOAL_KEY, state.profile?.onboardingGoal || ''))
  const [xp, setXp] = useState(0)
  const [muted, setMuted] = useState(() => safeGet(TOUR_MUTE_KEY, '0') === '1')
  const [reducedMotion, setReducedMotion] = useState(false)
  const [typedTagline, setTypedTagline] = useState('')
  const [selectedRole, setSelectedRole] = useState('')
  const [revealedSkills, setRevealedSkills] = useState(0)
  const [matchScore, setMatchScore] = useState(0)
  const [recruiterRevealed, setRecruiterRevealed] = useState(false)
  const [recruiterChoice, setRecruiterChoice] = useState('')
  const [roadmapCount, setRoadmapCount] = useState(0)
  const [proofBuilderAwarded, setProofBuilderAwarded] = useState(false)
  const [selectedMissions, setSelectedMissions] = useState(() => getStoredMissions(state.profile?.careerMissions))
  const [typedResume, setTypedResume] = useState('')
  const [skipConfirm, setSkipConfirm] = useState(false)
  const [confetti, setConfetti] = useState({ id: 0, power: 1 })

  const audioContextRef = useRef(null)
  const audioUnlockedRef = useRef(false)
  const playSoundRef = useRef(() => {})
  const completedSlidesRef = useRef(new Set())
  const finalePlayedRef = useRef(false)
  const roadmapStampPlayedRef = useRef(false)
  const proofBuilderAwardedRef = useRef(false)
  const cancelSkipRef = useRef(null)

  const tagline = 'Explore careers. Close skill gaps. Get job-ready.'
  const goalOptions = [
    { id: 'job', label: copy.goalJob, icon: '💼' },
    { id: 'higher-studies', label: copy.goalStudies, icon: '🎓' },
    { id: 'not-sure', label: copy.goalUnsure, icon: '🧭' },
  ]
  const selectedRoleData = ROLES.find((role) => role.id === selectedRole)
  const selectedMissionSet = new Set(selectedMissions)
  const selectedMissionRoutes = new Set(MISSIONS.filter((mission) => selectedMissionSet.has(mission.id)).flatMap((mission) => mission.routes))
  const slide3Ready = recruiterRevealed && roadmapCount >= 15
  const canFinishMissions = selectedMissions.length > 0
  const progressPercent = Math.round(((step - 1) / 5) * 100)
  const displayName = name.trim() || (isHindi ? 'दोस्त' : 'friend')
  const goalLabel = goalOptions.find((option) => option.id === goal)?.label || (isHindi ? 'अभी तय नहीं' : 'Not sure')
  const fullResume = `${displayName}\n${isHindi ? 'लक्ष्य' : 'Goal'}: ${goalLabel}\n${isHindi ? 'अगला कदम' : 'Next step'}: ${isHindi ? 'एक role guide चुनें और skill gap देखें' : 'Choose a role guide and explore your skill gaps'}`

  const launchConfetti = useCallback((power = 1) => {
    setConfetti((current) => ({ id: current.id + 1, power }))
  }, [])

  const unlockAudio = useCallback(() => {
    if (typeof window === 'undefined') return
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return
    if (!audioContextRef.current) audioContextRef.current = new AudioContextClass()
    audioUnlockedRef.current = true
    if (audioContextRef.current.state === 'suspended') audioContextRef.current.resume().catch(() => {})
  }, [])

  const playSound = useCallback((sound) => {
    const audio = audioContextRef.current
    if (muted || !audioUnlockedRef.current || !audio) return
    const now = audio.currentTime

    const tone = (frequency, endingFrequency, startAt, duration, wave = 'sine', volume = 0.045) => {
      const oscillator = audio.createOscillator()
      const gain = audio.createGain()
      oscillator.type = wave
      oscillator.frequency.setValueAtTime(frequency, startAt)
      if (endingFrequency) oscillator.frequency.exponentialRampToValueAtTime(endingFrequency, startAt + duration)
      gain.gain.setValueAtTime(0.0001, startAt)
      gain.gain.exponentialRampToValueAtTime(volume, startAt + Math.min(0.02, duration / 3))
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
      oscillator.connect(gain)
      gain.connect(audio.destination)
      oscillator.start(startAt)
      oscillator.stop(startAt + duration + 0.015)
    }

    if (sound === 'whoosh') tone(420, 150, now, 0.28, 'sawtooth', 0.025)
    if (sound === 'pop') tone(520, 860, now, 0.075, 'sine', 0.04)
    if (sound === 'stamp') {
      tone(125, 58, now, 0.14, 'triangle', 0.065)
      tone(76, 44, now + 0.035, 0.12, 'sine', 0.035)
    }
    if (sound === 'victory') {
      tone(523.25, 523.25, now, 0.13, 'sine', 0.045)
      tone(659.25, 659.25, now + 0.12, 0.15, 'sine', 0.05)
      tone(783.99, 783.99, now + 0.26, 0.25, 'sine', 0.055)
    }
  }, [muted])

  useEffect(() => {
    playSoundRef.current = playSound
  }, [playSound])

  useEffect(() => {
    const skipTour = state.tutorialDone || state.profile.role === 'recruiter'
    if (!booted || skipTour) {
      if (skipTour) setVisible(false)
      return undefined
    }
    const timer = window.setTimeout(() => setVisible(true), 450)
    return () => window.clearTimeout(timer)
  }, [booted, state.tutorialDone, state.profile.role])

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!media) return undefined
    const update = () => setReducedMotion(media.matches)
    update()
    media.addEventListener?.('change', update)
    return () => media.removeEventListener?.('change', update)
  }, [])

  useEffect(() => {
    if (!booted) return
    if (!name && state.profile?.name) setName(state.profile.name)
    if (!goal && state.profile?.onboardingGoal) setGoal(state.profile.onboardingGoal)
  }, [booted, goal, name, state.profile?.name, state.profile?.onboardingGoal])

  useEffect(() => {
    const replayTour = () => {
      completedSlidesRef.current = new Set()
      finalePlayedRef.current = false
      setStep(1)
      setXp(0)
      setSelectedRole('')
      setRevealedSkills(0)
      setMatchScore(0)
      setRecruiterRevealed(false)
      setRecruiterChoice('')
      setRoadmapCount(0)
      setProofBuilderAwarded(false)
      roadmapStampPlayedRef.current = false
      proofBuilderAwardedRef.current = false
      setTypedResume('')
      setSkipConfirm(false)
      setVisible(true)
    }
    window.addEventListener(REPLAY_EVENT, replayTour)
    return () => window.removeEventListener(REPLAY_EVENT, replayTour)
  }, [])

  useEffect(() => {
    if (step !== 1) return undefined
    if (reducedMotion) {
      setTypedTagline(tagline)
      return undefined
    }
    setTypedTagline('')
    let index = 0
    const timer = window.setInterval(() => {
      index += 1
      setTypedTagline(tagline.slice(0, index))
      if (index >= tagline.length) window.clearInterval(timer)
    }, 34)
    return () => window.clearInterval(timer)
  }, [step, reducedMotion])

  useEffect(() => {
    if (step !== 2 || !selectedRoleData) return undefined
    const skills = selectedRoleData.skills
    setRevealedSkills(0)
    setMatchScore(0)
    if (reducedMotion) {
      setRevealedSkills(skills.length)
      setMatchScore(40)
      return undefined
    }
    let revealed = 0
    let score = 0
    const timer = window.setInterval(() => {
      if (revealed < skills.length) {
        revealed += 1
        setRevealedSkills(revealed)
        playSoundRef.current('pop')
      }
      if (score < 40) {
        score = Math.min(40, score + 4)
        setMatchScore(score)
      }
      if (revealed >= skills.length && score >= 40) window.clearInterval(timer)
    }, 185)
    return () => window.clearInterval(timer)
  }, [step, selectedRole, reducedMotion])

  useEffect(() => {
    if (step !== 3 || !recruiterRevealed) return undefined
    setRoadmapCount(0)
    if (reducedMotion) {
      setRoadmapCount(15)
      return undefined
    }
    let count = 0
    const timer = window.setInterval(() => {
      count = Math.min(15, count + 1)
      setRoadmapCount(count)
      if (count >= 15) window.clearInterval(timer)
    }, 75)
    return () => window.clearInterval(timer)
  }, [step, recruiterRevealed, reducedMotion])

  useEffect(() => {
    if (step !== 3 || !recruiterRevealed || roadmapCount < 15 || roadmapStampPlayedRef.current) return
    roadmapStampPlayedRef.current = true
    playSoundRef.current('stamp')
  }, [step, recruiterRevealed, roadmapCount])

  useEffect(() => {
    if (step !== 5) return undefined
    setTypedResume('')
    if (!finalePlayedRef.current) {
      finalePlayedRef.current = true
      launchConfetti(1.35)
      playSoundRef.current('victory')
    }
    if (reducedMotion) {
      setTypedResume(fullResume)
      return undefined
    }
    let index = 0
    const timer = window.setInterval(() => {
      index = Math.min(fullResume.length, index + 2)
      setTypedResume(fullResume.slice(0, index))
      if (index >= fullResume.length) window.clearInterval(timer)
    }, 28)
    return () => window.clearInterval(timer)
  }, [step, reducedMotion, fullResume, launchConfetti])

  useEffect(() => {
    if (!skipConfirm) return undefined
    const timer = window.setTimeout(() => cancelSkipRef.current?.focus(), 0)
    return () => window.clearTimeout(timer)
  }, [skipConfirm])

  useEffect(() => {
    if (!visible) return undefined
    const handleKeyboard = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setSkipConfirm((current) => !current)
      }
    }
    window.addEventListener('keydown', handleKeyboard)
    return () => window.removeEventListener('keydown', handleKeyboard)
  }, [visible])

  useEffect(() => () => {
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') audioContextRef.current.close().catch(() => {})
  }, [])

  const completeSlide = (slideNumber) => {
    if (completedSlidesRef.current.has(slideNumber)) return
    completedSlidesRef.current.add(slideNumber)
    setXp((current) => Math.min(100, current + 20))
  }

  const handleWelcomeSubmit = (event) => {
    event.preventDefault()
    const cleanName = name.trim().slice(0, 40)
    if (!cleanName || !goal) return
    unlockAudio()
    setName(cleanName)
    safeSet(TOUR_NAME_KEY, cleanName)
    safeSet(TOUR_GOAL_KEY, goal)
    if (user) updateProfile({ name: cleanName, onboardingGoal: goal })
    playSoundRef.current('whoosh')
    launchConfetti(0.55)
    completeSlide(1)
    setStep(2)
  }

  const chooseRole = (roleId) => {
    unlockAudio()
    setSelectedRole(roleId)
    playSoundRef.current('pop')
  }

  const answerRecruiterTest = () => {
    unlockAudio()
    setRecruiterChoice('b')
    setRecruiterRevealed(true)
    playSoundRef.current('pop')
  }

  const persistMissionChoices = (missionIds) => {
    setSelectedMissions(missionIds)
    safeSet(MISSION_STORAGE_KEY, JSON.stringify(missionIds))
    if (user) updateProfile({ careerMissions: missionIds })
  }

  const toggleMission = (missionId) => {
    unlockAudio()
    const next = selectedMissions.includes(missionId)
      ? selectedMissions.filter((id) => id !== missionId)
      : [...selectedMissions, missionId]
    persistMissionChoices(next)
    playSoundRef.current('pop')
  }

  const completeProofBuilder = () => {
    if (!slide3Ready || proofBuilderAwardedRef.current) return
    proofBuilderAwardedRef.current = true
    completeSlide(3)
    setProofBuilderAwarded(true)
    safeSet(PROOF_BADGE_KEY, '1')
    if (user) updateProfile({ proofBuilderBadge: true })
    launchConfetti(0.75)
    window.setTimeout(() => setStep(4), 850)
  }

  const advanceFromRole = () => {
    if (!selectedRoleData || revealedSkills < selectedRoleData.skills.length || matchScore < 40) return
    unlockAudio()
    completeSlide(2)
    setStep(3)
  }

  const advanceFromProjects = () => completeProofBuilder()

  const handleTelegramJoin = (event) => {
    if (!slide3Ready || proofBuilderAwardedRef.current) {
      event.preventDefault()
      return
    }
    completeProofBuilder()
  }

  const advanceFromTour = () => {
    if (!canFinishMissions) return
    safeSet(MISSION_STORAGE_KEY, JSON.stringify(selectedMissions))
    if (user) updateProfile({ careerMissions: selectedMissions })
    unlockAudio()
    playSoundRef.current('victory')
    completeSlide(4)
    setStep(5)
  }

  const requestSkip = () => setSkipConfirm(true)

  const confirmSkip = () => {
    setSkipConfirm(false)
    completeTutorial()
    setVisible(false)
  }

  const finishAndNavigate = () => {
    completeSlide(5)
    safeSet('lakshya_tour_badge', 'career-explorer')
    safeSet('lakshya_tour_xp', '100')
    if (user) updateProfile({ tourXp: 100, tourBadge: 'Career Explorer' })
    completeTutorial()
    setVisible(false)
    navigate('/chat')
  }

  if (!visible) return null

  const headingByStep = {
    1: copy.welcomeTitle,
    2: copy.careerTitle,
    3: copy.projectsTitle,
    4: copy.tourTitle,
    5: copy.finaleTitle,
  }

  return (
    <div
      className="la-onboarding fixed inset-0 z-[100] overflow-y-auto bg-slate-950/95 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="la-tour-heading"
    >
      <style>{`
        .la-onboarding { color-scheme: dark; }
        .la-confetti-canvas { position: fixed; inset: 0; z-index: 1; width: 100%; height: 100%; pointer-events: none; }
        .la-tour-shell { position: relative; z-index: 2; min-height: min(720px, calc(100dvh - 24px)); }
        .la-slide-in { animation: la-slide-in .36s cubic-bezier(.2,.8,.2,1) both; }
        .la-logo-float { animation: la-logo-float 3s ease-in-out infinite; }
        .la-pulse { animation: la-soft-pulse 1.6s ease-in-out infinite; }
        .la-skill-in { animation: la-skill-in .35s cubic-bezier(.18,.89,.32,1.28) both; }
        .la-stamp-in { animation: la-stamp-in .55s cubic-bezier(.2,.9,.3,1.35) both; }
        .la-unlock-in { animation: la-unlock-in .48s cubic-bezier(.2,.9,.3,1.25) both; }
        .la-caret { display: inline-block; animation: la-blink .9s steps(2, start) infinite; }
        @keyframes la-slide-in { from { opacity: 0; transform: translateY(16px) scale(.99); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes la-logo-float { 0%,100% { transform: translateY(0) rotate(-5deg); } 50% { transform: translateY(-6px) rotate(5deg); } }
        @keyframes la-soft-pulse { 0%,100% { box-shadow: 0 0 0 0 rgba(129,140,248,.08); transform: scale(1); } 50% { box-shadow: 0 0 0 8px rgba(129,140,248,.09); transform: scale(1.025); } }
        @keyframes la-skill-in { from { opacity: 0; transform: translate(-12px, 8px) scale(.82); } to { opacity: 1; transform: translate(0,0) scale(1); } }
        @keyframes la-stamp-in { 0% { opacity: 0; transform: rotate(-18deg) scale(1.8); } 70% { opacity: 1; transform: rotate(-12deg) scale(.88); } 100% { opacity: 1; transform: rotate(-12deg) scale(1); } }
        @keyframes la-unlock-in { from { opacity: .3; transform: scale(.9); filter: blur(3px); } to { opacity: 1; transform: scale(1); filter: blur(0); } }
        @keyframes la-blink { to { visibility: hidden; } }
        @media (prefers-reduced-motion: reduce) {
          .la-onboarding *, .la-onboarding *::before, .la-onboarding *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; scroll-behavior: auto !important; transition-duration: .01ms !important; }
        }
      `}</style>
      <ConfettiCanvas burstKey={confetti.id} power={confetti.power} reducedMotion={reducedMotion} />

      <div className="la-tour-shell mx-auto flex w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border border-slate-700/80 bg-slate-900 shadow-2xl shadow-indigo-950/50">
        <header className="border-b border-slate-800 bg-slate-900/95 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-400 to-violet-700 text-xl shadow-lg shadow-indigo-900/40" aria-hidden="true">🧭</div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-xs font-bold uppercase tracking-[.15em] text-indigo-200">Lakshya AI · Career Quest</p>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-2.5 py-1 text-xs font-extrabold text-amber-200" aria-live="polite" aria-label={`${xp} experience points`}>
                    ✦ {xp} {copy.xp}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudio()
                      setMuted((current) => {
                        const next = !current
                        safeSet(TOUR_MUTE_KEY, next ? '1' : '0')
                        return next
                      })
                    }}
                    className="grid h-9 w-9 place-items-center rounded-xl border border-slate-700 bg-slate-800 text-base text-slate-200 transition hover:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    aria-label={muted ? copy.unmute : copy.mute}
                    title={muted ? copy.unmute : copy.mute}
                  >
                    {muted ? '🔇' : '🔊'}
                  </button>
                  <button
                    type="button"
                    onClick={requestSkip}
                    className="rounded-lg px-2 py-1 text-xs font-medium text-slate-400 underline decoration-slate-600 underline-offset-4 transition hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    aria-label={copy.skipAria}
                  >
                    {copy.skip}
                  </button>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div
                  className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800"
                  role="progressbar"
                  aria-label={`${copy.progress}: ${step} of 5`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progressPercent}
                >
                  <div className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-violet-400 to-cyan-300 transition-[width] duration-500" style={{ width: `${progressPercent}%` }} />
                </div>
                <span className="text-[11px] font-semibold tabular-nums text-slate-400">{step}/5</span>
              </div>
            </div>
          </div>
        </header>

        <main key={step} className="la-slide-in flex-1 px-4 py-5 sm:px-7 sm:py-7">
          <h1 id="la-tour-heading" className="sr-only">{headingByStep[step]}</h1>

          {step === 1 && (
            <section aria-labelledby="la-welcome-title" className="mx-auto max-w-2xl">
              <div className="text-center">
                <div className="la-logo-float mx-auto grid h-16 w-16 place-items-center rounded-[22px] border border-indigo-300/30 bg-gradient-to-br from-indigo-500/30 to-violet-700/30 text-4xl shadow-xl shadow-indigo-950/60" aria-hidden="true">🎯</div>
                <p className="mt-3 text-[11px] font-extrabold uppercase tracking-[.22em] text-indigo-300">First-time setup · 1 / 5</p>
                <h2 id="la-welcome-title" className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">{copy.welcomeTitle}</h2>
                <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">{copy.welcomeSub}</p>
                <p className="mt-4 min-h-6 text-sm font-semibold text-cyan-200" aria-label="Lakshya AI tagline">
                  {typedTagline}<span className="la-caret ml-0.5 text-indigo-300" aria-hidden="true">|</span>
                </p>
              </div>

              <form onSubmit={handleWelcomeSubmit} className="mt-6 rounded-2xl border border-slate-700/80 bg-slate-950/50 p-4 sm:p-5">
                <label htmlFor="la-tour-name" className="block text-sm font-bold text-slate-200">{copy.nameLabel}</label>
                <input
                  id="la-tour-name"
                  name="name"
                  type="text"
                  value={name}
                  maxLength={40}
                  autoComplete="given-name"
                  placeholder={copy.namePlaceholder}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20"
                  aria-label={copy.nameLabel}
                />
                <p className="mt-2 min-h-5 text-sm font-semibold text-cyan-200" aria-live="polite">
                  {name.trim() ? `Hi ${name.trim()}!` : copy.greeting}
                </p>

                <fieldset className="mt-4">
                  <legend className="text-sm font-bold text-slate-200">{copy.goalLabel}</legend>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {goalOptions.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => { unlockAudio(); setGoal(option.id); playSoundRef.current('pop') }}
                        aria-pressed={goal === option.id}
                        className={`rounded-xl border px-3 py-3 text-left text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-indigo-400 ${goal === option.id ? 'border-indigo-400 bg-indigo-500/15 text-white' : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'}`}
                      >
                        <span className="mr-2" aria-hidden="true">{option.icon}</span>{option.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <p className="mt-3 text-[11px] leading-relaxed text-slate-500">{copy.welcomeSaved}</p>
                <button
                  type="submit"
                  disabled={!name.trim() || !goal}
                  className="mt-4 w-full rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-indigo-950/40 transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                  aria-label={copy.start}
                >
                  {copy.start} →
                </button>
              </form>
            </section>
          )}

          {step === 2 && (
            <section aria-labelledby="la-career-title">
              <div className="text-center">
                <p className="text-[11px] font-extrabold uppercase tracking-[.22em] text-indigo-300">2 / 5 · Explore</p>
                <h2 id="la-career-title" className="mt-2 text-2xl font-black text-white sm:text-3xl">{copy.careerTitle}</h2>
                <p className="mt-2 text-sm text-slate-400">{copy.careerSub}</p>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {ROLES.map((role) => (
                  <button
                    type="button"
                    key={role.id}
                    onClick={() => chooseRole(role.id)}
                    aria-pressed={selectedRole === role.id}
                    aria-label={`${copy.selectRole}: ${role.name}`}
                    className={`rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-indigo-400 ${selectedRole === role.id ? 'border-indigo-400 bg-indigo-500/15 shadow-lg shadow-indigo-950/30' : 'border-slate-700 bg-slate-950/50 hover:border-slate-500'}`}
                  >
                    <span className="text-3xl" aria-hidden="true">{role.icon}</span>
                    <span className="mt-3 block font-extrabold text-white">{role.name}</span>
                    <span className="mt-1 block text-xs text-slate-400">{selectedRole === role.id ? copy.roleSelected : copy.selectRole}</span>
                  </button>
                ))}
              </div>

              {selectedRoleData && (
                <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-950/60 p-4 sm:p-5" aria-live="polite">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-white">{copy.skillPreview}: {selectedRoleData.name}</h3>
                      <p className="mt-1 text-xs text-slate-500">{copy.matchPreview}</p>
                    </div>
                    <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-3 py-2 text-right">
                      <span className="block text-2xl font-black tabular-nums text-cyan-200">{matchScore}%</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Preview</span>
                    </div>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-label={copy.matchPreview} aria-valuemin={0} aria-valuemax={40} aria-valuenow={matchScore}>
                    <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400 transition-[width] duration-200" style={{ width: `${(matchScore / 40) * 100}%` }} />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {selectedRoleData.skills.map((skill, index) => index < revealedSkills ? (
                      <span key={skill} className="la-skill-in rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold text-cyan-100" style={{ animationDelay: `${index * 30}ms` }}>{skill}</span>
                    ) : null)}
                  </div>
                </div>
              )}

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={advanceFromRole}
                  disabled={!selectedRoleData || revealedSkills < (selectedRoleData?.skills.length || 0) || matchScore < 40}
                  className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label={copy.continue}
                >
                  {copy.continue} →
                </button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section aria-labelledby="la-projects-title" className="space-y-4">
              <div className="text-center">
                <p className="text-[11px] font-extrabold uppercase tracking-[.22em] text-indigo-300">3 / 5 · Proof</p>
                <h2 id="la-projects-title" className="mt-2 text-2xl font-black text-white sm:text-3xl">{copy.projectsTitle}</h2>
                <p className="mt-2 text-sm text-slate-400">{copy.projectsSub}</p>
              </div>

              <section className="rounded-2xl border border-slate-700 bg-slate-950/55 p-4 sm:p-5" aria-labelledby="la-recruiter-question">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-indigo-300">Step 1 · Recruiter test</p>
                  <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-2 py-1 text-[10px] font-bold text-amber-200">{copy.example} scenario</span>
                </div>
                <h3 id="la-recruiter-question" className="mt-2 text-base font-bold leading-relaxed text-white sm:text-lg">{copy.recruiterQuestion}</h3>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2" role="group" aria-label="Choose a sample resume">
                  <button
                    type="button"
                    onClick={answerRecruiterTest}
                    disabled={recruiterRevealed}
                    aria-pressed={recruiterChoice === 'a'}
                    aria-label="Choose Resume A, skills without proof"
                    className={`rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:cursor-default ${recruiterRevealed ? 'scale-[.98] border-slate-800 bg-slate-900/35 opacity-40' : 'border-slate-700 bg-slate-900 hover:border-indigo-400'}`}
                  >
                    <div className="flex items-center justify-between gap-2"><span className="font-extrabold text-white">{copy.resumeA}</span><span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{copy.example}</span></div>
                    <p className="mt-3 text-sm text-slate-200">{copy.resumeASkills}</p>
                    <p className="mt-2 text-xs text-rose-300">{copy.noProof}</p>
                  </button>
                  <button
                    type="button"
                    onClick={answerRecruiterTest}
                    disabled={recruiterRevealed}
                    aria-pressed={recruiterChoice === 'b'}
                    aria-label="Choose Resume B, three live projects and hackathon certificate"
                    className={`rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:cursor-default ${recruiterRevealed ? 'scale-[1.01] border-emerald-300 bg-emerald-400/10 shadow-lg shadow-emerald-950/30 ring-2 ring-emerald-300/30' : 'border-slate-700 bg-slate-900 hover:border-emerald-300/60'}`}
                  >
                    <div className="flex items-center justify-between gap-2"><span className="font-extrabold text-white">{copy.resumeB}</span><span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{copy.example}</span></div>
                    <p className="mt-3 text-sm font-semibold text-emerald-100">{copy.resumeBProof}</p>
                    <p className="mt-2 text-xs text-slate-400">Evidence example · not a real student record</p>
                  </button>
                </div>
                {recruiterRevealed && <p className="la-unlock-in mt-3 rounded-xl border border-cyan-300/20 bg-cyan-300/5 px-3 py-2 text-sm font-extrabold text-cyan-100" role="status">{copy.recruiterReveal}</p>}
              </section>

              {recruiterRevealed && (
                <section className="la-slide-in rounded-2xl border border-indigo-400/25 bg-indigo-500/5 p-4 sm:p-5" aria-labelledby="la-roadmap-title">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-indigo-300">Step 2 · Roadmap</p>
                      <h3 id="la-roadmap-title" className="mt-1 font-extrabold text-white">{copy.roadmapTitle}</h3>
                    </div>
                    <span className="rounded-full bg-indigo-400/10 px-3 py-1 text-sm font-black tabular-nums text-indigo-100" aria-live="polite">{roadmapCount}/15</span>
                  </div>
                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-label="15-project roadmap progress" aria-valuemin={0} aria-valuemax={15} aria-valuenow={roadmapCount}>
                    <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-emerald-300 transition-[width] duration-100" style={{ width: `${(roadmapCount / 15) * 100}%` }} />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    {[
                      { range: '1–5', label: copy.stageBasics },
                      { range: '6–10', label: copy.stageProjects },
                      { range: '11–15', label: copy.stageReady },
                    ].map((stage, index) => (
                      <div key={stage.range} className={`rounded-lg px-1.5 py-2 transition ${roadmapCount >= (index + 1) * 5 ? 'bg-emerald-400/10 text-emerald-100' : 'bg-slate-900/70 text-slate-500'}`}>
                        <span className="block text-[10px] font-black tabular-nums">{stage.range}</span>
                        <span className="mt-1 block text-[9px] font-semibold leading-tight sm:text-[11px]">{stage.label}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-center text-xs font-semibold text-slate-300">{copy.roadmapLine}</p>
                </section>
              )}

              {recruiterRevealed && roadmapCount >= 15 && (
                <section className="la-slide-in rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/75 via-slate-900 to-indigo-950/60 p-4 sm:p-5" aria-labelledby="la-telegram-proof-title">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-cyan-300">Step 3 · {copy.flowTitle}</p>
                      <h3 id="la-telegram-proof-title" className="mt-1 text-base font-extrabold text-white">{copy.problemLine}</h3>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="la-stamp-in -rotate-12 rounded border-[3px] border-emerald-300/80 px-2 py-1 text-[10px] font-black tracking-[.12em] text-emerald-200" aria-label="Example verified stamp, not a real award">VERIFIED</span>
                      <span className="rounded-full bg-amber-300/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-amber-200">{copy.example}</span>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-center text-[10px] font-bold sm:text-xs" aria-label="Example proof-building flow">
                    {['Telegram community', 'Hackathon', 'Certificate', 'Verified'].map((item, index) => (
                      <span key={item} className="flex items-center gap-2">
                        <span className={`rounded-lg border px-2 py-2 ${index === 3 ? 'border-emerald-300/30 bg-emerald-300/10 text-emerald-100' : 'border-slate-700 bg-slate-950/70 text-slate-200'}`}>{item}</span>
                        {index < 3 && <span className="text-cyan-300" aria-hidden="true">→</span>}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 text-[10px] leading-relaxed text-slate-400">{copy.flowNote} No stamp here is an actual project review.</p>
                  {proofBuilderAwarded && <div className="la-unlock-in mt-3 rounded-xl border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-sm font-extrabold text-amber-100" role="status">🏅 {copy.proofBadge} · +20 XP <span className="ml-1 text-[10px] font-medium text-amber-100/70">{copy.proofBadgeNote}</span></div>}
                  <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={advanceFromProjects}
                      disabled={!slide3Ready || proofBuilderAwarded}
                      className="rounded-xl border border-slate-600 bg-slate-800 px-4 py-3 text-sm font-bold text-slate-200 transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label={copy.later}
                    >
                      {copy.later}
                    </button>
                    <a
                      href={TELEGRAM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleTelegramJoin}
                      aria-disabled={!slide3Ready || proofBuilderAwarded}
                      className={`rounded-xl px-5 py-3 text-center text-sm font-extrabold text-slate-950 transition focus:outline-none focus:ring-2 focus:ring-cyan-200 ${slide3Ready && !proofBuilderAwarded ? 'bg-cyan-400 hover:bg-cyan-300' : 'pointer-events-none bg-cyan-400/40 opacity-50'}`}
                      aria-label={copy.joinTelegram}
                    >
                      ✈️ {copy.joinTelegram} ↗
                    </a>
                  </div>
                </section>
              )}
            </section>
          )}

          {step === 4 && (
            <section aria-labelledby="la-tour-title" className="space-y-4">
              <div className="text-center">
                <p className="text-[11px] font-extrabold uppercase tracking-[.22em] text-indigo-300">4 / 5 · Mission</p>
                <h2 id="la-tour-title" className="mt-2 text-2xl font-black text-white sm:text-3xl">{copy.tourTitle}</h2>
                <p className="mt-2 text-sm text-slate-400">{copy.tourSub}</p>
              </div>

              <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Choose one or more career missions">
                {MISSIONS.map((mission) => {
                  const selected = selectedMissionSet.has(mission.id)
                  return (
                    <button
                      type="button"
                      key={mission.id}
                      onClick={() => toggleMission(mission.id)}
                      aria-pressed={selected}
                      aria-label={`${mission.label}${selected ? ' — selected' : ' — select mission'}`}
                      className={`flex min-h-16 items-center gap-3 rounded-xl border p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-indigo-400 ${selected ? 'border-cyan-300/50 bg-cyan-300/10 shadow-md shadow-cyan-950/20' : 'border-slate-700 bg-slate-950/55 hover:border-indigo-400'}`}
                    >
                      <span className="text-2xl" aria-hidden="true">{mission.icon}</span>
                      <span className="min-w-0 flex-1 text-sm font-bold text-white">{mission.label}</span>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-black uppercase tracking-wider ${selected ? 'bg-cyan-300/15 text-cyan-100' : 'bg-slate-800 text-slate-500'}`}>{selected ? '✓' : '+'}</span>
                    </button>
                  )
                })}
              </div>

              {selectedMissions.length > 0 && (
                <div className="la-slide-in space-y-3" aria-live="polite">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-extrabold text-white">{copy.missionSaved}</h3>
                    <span className="text-[10px] font-semibold text-slate-500">{selectedMissions.length} {copy.missionCount}</span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {MISSIONS.filter((mission) => selectedMissionSet.has(mission.id)).map((mission) => (
                      <article key={mission.id} className="la-unlock-in rounded-xl border border-slate-700 bg-slate-950/65 p-3" aria-label={`${mission.label} demo preview`}>
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <h4 className="text-xs font-extrabold text-slate-100">{mission.label}</h4>
                          <span className="rounded-full border border-violet-300/25 bg-violet-300/10 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-violet-200">{copy.demo}</span>
                        </div>

                        {mission.preview === 'chatbot' && (
                          <div>
                            <div className="grid grid-cols-3 gap-1.5 text-center text-[9px] font-bold text-slate-300">
                              {['Field', 'Role', 'Level'].map((option, index) => <span key={option} className="la-skill-in rounded-lg border border-indigo-300/20 bg-indigo-300/10 px-1.5 py-2" style={{ animationDelay: `${index * 120}ms` }}>{option}</span>)}
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1.5">{['Python', 'SQL', 'REST APIs'].map((skill, index) => <span key={skill} className="la-skill-in rounded-full bg-cyan-300/10 px-2 py-1 text-[9px] font-semibold text-cyan-100" style={{ animationDelay: `${(index + 3) * 120}ms` }}>{skill}</span>)}</div>
                          </div>
                        )}

                        {mission.preview === 'portfolio' && (
                          <div className="grid grid-cols-2 gap-2 text-[9px]">
                            <div className="rounded-lg border border-slate-700 bg-slate-900 p-2"><p className="font-bold text-indigo-200">Profile · Demo</p><p className="mt-1 text-slate-400">Name: {name.trim() || 'Your name'}</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700"><span className="la-skill-in block h-full w-[72%] origin-left rounded-full bg-indigo-400" /></div></div>
                            <div className="rounded-lg border border-slate-700 bg-slate-900 p-2"><p className="font-bold text-cyan-200">Projects · Demo</p><p className="mt-1 text-slate-400">Add your own project evidence</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700"><span className="la-skill-in block h-full w-[58%] origin-left rounded-full bg-cyan-400" /></div></div>
                          </div>
                        )}

                        {mission.preview === 'resume' && (
                          <div className="overflow-hidden rounded-lg border border-slate-700 bg-slate-900 p-2 text-[9px] text-slate-300">
                            <p className="font-bold text-white">{copy.resumeTitle}</p>
                            <p className="mt-1 overflow-hidden whitespace-nowrap text-cyan-100"><span className={reducedMotion ? '' : 'la-skill-in'}>{displayName} · {goalLabel} · Skills · Projects</span></p>
                          </div>
                        )}

                        {mission.preview === 'community' && (
                          <div className="overflow-hidden rounded-lg border border-slate-700 bg-slate-900 p-2" aria-label="Demo placeholders only, not actual student profiles">
                            <div className={`flex w-max gap-2 ${reducedMotion ? '' : 'la-skill-in'}`}>
                              {[0, 1, 2, 3].map((card) => <div key={card} className="w-28 shrink-0 rounded-lg border border-slate-700 bg-slate-950 p-2"><p className="text-[9px] font-bold text-slate-200">Public portfolio</p><p className="mt-1 text-[8px] text-slate-500">Shown only if a student opts in</p></div>)}
                            </div>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-700 bg-slate-950/50 p-3">
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[.16em] text-slate-500">Your path</p>
                <ol className="grid grid-cols-5 gap-1" aria-label="Career platform path">
                  {MISSION_PATH.map((node) => {
                    const active = selectedMissionRoutes.has(node.id)
                    return (
                      <li key={node.id} className={`min-w-0 rounded-lg px-1 py-2 text-center transition ${active ? 'border border-cyan-300/30 bg-cyan-300/10 text-cyan-100 shadow-md shadow-cyan-950/20' : 'border border-slate-800 bg-slate-900/60 text-slate-600 opacity-50'}`}>
                        <span className="block text-sm" aria-hidden="true">{node.icon}</span>
                        <span className="mt-1 block break-words text-[8px] font-bold sm:text-[10px]">{node.label}</span>
                      </li>
                    )
                  })}
                </ol>
                <p className="mt-2 text-center text-[9px] font-semibold text-slate-500" aria-hidden="true">Chatbot → Profile → Projects → Resume → Community</p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-400" aria-live="polite">{canFinishMissions ? `${selectedMissions.length} ${copy.missionCount} · ${copy.missionSaved}` : 'Finish ke liye kam se kam ek mission chuno.'}</p>
                <button
                  type="button"
                  onClick={advanceFromTour}
                  disabled={!canFinishMissions}
                  className={`rounded-xl px-5 py-3 text-sm font-extrabold text-white transition focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-35 ${canFinishMissions ? 'la-unlock-in bg-gradient-to-r from-emerald-500 to-cyan-500' : 'bg-slate-700'}`}
                  aria-label={copy.finishMissions}
                >
                  {copy.finishMissions} →
                </button>
              </div>
            </section>
          )}

          {step === 5 && (
            <section aria-labelledby="la-finale-title" className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-extrabold uppercase tracking-[.22em] text-indigo-300">5 / 5 · Finale</p>
              <h2 id="la-finale-title" className="mt-2 text-3xl font-black text-white sm:text-4xl">{copy.finaleTitle} 🎉</h2>
              <p className="mt-2 text-sm text-slate-400">{copy.finaleSub}</p>

              <div className="mt-5 rounded-2xl border border-slate-700 bg-slate-950/70 p-4 text-left shadow-inner shadow-black/20 sm:p-5">
                <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-slate-500">{copy.resumeTitle}</p>
                <pre className="mt-3 min-h-24 whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-cyan-100" aria-live="polite">{typedResume}<span className="la-caret text-indigo-300" aria-hidden="true">|</span></pre>
              </div>

              <div className="la-unlock-in mx-auto mt-5 max-w-md rounded-2xl border border-amber-300/35 bg-gradient-to-r from-amber-400/10 via-orange-400/10 to-fuchsia-400/10 p-4">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-amber-300/40 bg-amber-300/10 text-2xl">🏅</div>
                <h3 className="mt-2 text-lg font-black text-amber-100">{copy.badge}</h3>
                <p className="mt-1 text-[11px] font-semibold text-amber-100/70">{copy.badgeNote}</p>
                <p className="mt-2 text-[10px] text-slate-500">{copy.tourBadgeHint}</p>
              </div>

              <button
                type="button"
                onClick={finishAndNavigate}
                className="mt-6 w-full rounded-xl bg-gradient-to-r from-indigo-500 via-violet-600 to-fuchsia-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-indigo-950/40 transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-indigo-300 sm:w-auto"
                aria-label={copy.cta}
              >
                {copy.cta} →
              </button>
            </section>
          )}
        </main>

        {!user && (
          <p className="border-t border-slate-800 px-4 py-2 text-center text-[10px] text-slate-500">
            {isHindi ? 'Tour flag localStorage में रहेगा; sign in होने पर profile के साथ भी सेव होगा।' : 'The tour flag uses localStorage and is also saved with your profile when signed in.'}
          </p>
        )}
      </div>

      {skipConfirm && (
        <div className="fixed inset-0 z-[120] grid place-items-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="la-skip-title"
            aria-describedby="la-skip-description"
            className="w-full max-w-sm rounded-2xl border border-amber-300/30 bg-slate-900 p-5 shadow-2xl"
          >
            <h2 id="la-skip-title" className="text-lg font-black text-white">{copy.skipTitle}</h2>
            <p id="la-skip-description" className="mt-2 text-sm leading-relaxed text-slate-300">{copy.skipText}</p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                ref={cancelSkipRef}
                type="button"
                onClick={() => setSkipConfirm(false)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                aria-label={copy.keepGoing}
              >
                {copy.keepGoing}
              </button>
              <button
                type="button"
                onClick={confirmSkip}
                className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-extrabold text-slate-950 focus:outline-none focus:ring-2 focus:ring-amber-200"
                aria-label={copy.skipAnyway}
              >
                {copy.skipAnyway}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
