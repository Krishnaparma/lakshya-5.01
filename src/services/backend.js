// Firebase Auth / Firestore backend. There is no local demo-account fallback.
// If Firebase is not configured, public pages still work and account features
// display a setup message instead of creating pretend users or storing profiles locally.
import { firebaseEnabled, getFirebase } from './firebase'

function authUnavailable() {
  return new Error('Account services are not configured for this Lakshya AI deployment. Please contact the site administrator.')
}

export function onAuth(cb) {
  if (!firebaseEnabled) {
    queueMicrotask(() => cb(null))
    return () => {}
  }

  let active = true
  let unsubscribe
  getFirebase()
    .then(({ fb, authSdk }) => {
      if (!active) return
      unsubscribe = authSdk.onAuthStateChanged(
        fb.auth,
        (u) => cb(u ? { uid: u.uid, name: u.displayName, email: u.email, photo: u.photoURL, provider: u.providerId } : null),
        (error) => {
          console.warn('Firebase Auth could not restore a session.', error)
          cb(null)
        }
      )
    })
    .catch((error) => {
      console.error('Firebase initialization failed.', error)
      cb(null)
    })

  return () => {
    active = false
    unsubscribe?.()
  }
}

export async function signInGoogle() {
  if (!firebaseEnabled) throw authUnavailable()
  const { fb, authSdk } = await getFirebase()
  const result = await authSdk.signInWithPopup(fb.auth, fb.googleProvider)
  const user = result.user
  return { uid: user.uid, name: user.displayName, email: user.email, photo: user.photoURL, provider: 'google' }
}

export async function signInEmail(email, password, name, isSignup) {
  if (!firebaseEnabled) throw authUnavailable()
  const { fb, authSdk } = await getFirebase()
  if (isSignup) {
    const result = await authSdk.createUserWithEmailAndPassword(fb.auth, email, password)
    if (name) await authSdk.updateProfile(result.user, { displayName: name })
    const user = result.user
    return { uid: user.uid, name: name || user.displayName, email: user.email, photo: '', provider: 'email' }
  }
  const result = await authSdk.signInWithEmailAndPassword(fb.auth, email, password)
  const user = result.user
  return { uid: user.uid, name: user.displayName || email.split('@')[0], email: user.email, photo: '', provider: 'email' }
}

export async function signOut() {
  if (!firebaseEnabled) return
  const { fb, authSdk } = await getFirebase()
  return authSdk.signOut(fb.auth)
}

/* ------------------------------- PRIVATE USER DATA ------------------------------- */

export async function loadState(uid) {
  if (!firebaseEnabled) return null
  try {
    const { fb, firestoreSdk } = await getFirebase()
    const snapshot = await firestoreSdk.getDoc(firestoreSdk.doc(fb.db, 'users', uid))
    return snapshot.exists() ? snapshot.data() : null
  } catch (error) {
    console.warn('Could not load account data from Firestore.', error)
    return null
  }
}

export async function saveState(uid, state) {
  if (!firebaseEnabled) throw authUnavailable()
  const { fb, firestoreSdk } = await getFirebase()
  await firestoreSdk.setDoc(firestoreSdk.doc(fb.db, 'users', uid), state, { merge: true })
  await syncPublicProfile(uid, state, { fb, firestoreSdk })
}

async function syncPublicProfile(uid, state, firebase) {
  const { fb, firestoreSdk } = firebase
  const profileRef = firestoreSdk.doc(fb.db, 'publicProfiles', uid)
  if (!state.profile?.isPublic) {
    await firestoreSdk.deleteDoc(profileRef)
    return
  }

  // Publish only portfolio fields explicitly opted into; never include contact info,
  // CGPA, account email, phone, or APAAR / ABC ID.
  const publicProjects = (state.projects || []).map((project) => ({
    id: project.id,
    title: project.title || '',
    desc: project.desc || '',
    tech: Array.isArray(project.tech) ? project.tech : [],
    github: project.github || '',
    preview: project.demo || '',
    verified: Boolean(project.verified),
  }))

  await firestoreSdk.setDoc(profileRef, {
    isPublic: true,
    name: state.profile.name || 'Lakshya AI student',
    headline: state.profile.headline || '',
    college: state.profile.college || '',
    github: state.profile.github || '',
    skills: Array.isArray(state.profile.skills) ? state.profile.skills : [],
    projects: publicProjects,
    updatedAt: new Date().toISOString(),
  })
}

/* ------------------------------- PLATFORM CONTENT ------------------------------- */

export async function loadAdminConfig() {
  if (!firebaseEnabled) return {}
  try {
    const { fb, firestoreSdk } = await getFirebase()
    const snapshot = await firestoreSdk.getDoc(firestoreSdk.doc(fb.db, 'appConfig', 'platform'))
    return snapshot.exists() ? snapshot.data() : {}
  } catch (error) {
    console.warn('Could not load platform content overrides.', error)
    return {}
  }
}

export async function saveAdminConfig(patch) {
  if (!firebaseEnabled) throw authUnavailable()
  const { fb, firestoreSdk } = await getFirebase()
  await firestoreSdk.setDoc(firestoreSdk.doc(fb.db, 'appConfig', 'platform'), patch, { merge: true })
}

export async function loadPublicProfiles() {
  if (!firebaseEnabled) return []
  try {
    const { fb, firestoreSdk } = await getFirebase()
    const snapshot = await firestoreSdk.getDocs(firestoreSdk.collection(fb.db, 'publicProfiles'))
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.warn('Could not load public student portfolios.', error)
    return []
  }
}
