// Firebase Auth, Firestore and Storage are lazy-loaded only when all deployment
// credentials are present. Without them, account services stay unavailable.
const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.DEV && typeof window !== 'undefined' && window.location.hostname === 'localhost'
    ? 'localhost'
    : import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const firebaseEnabled = Object.values(cfg).every(Boolean)
let firebasePromise

export function getFirebase() {
  if (!firebaseEnabled) return Promise.resolve(null)
  if (!firebasePromise) {
    firebasePromise = Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
      import('firebase/firestore'),
      import('firebase/storage'),
    ])
      .then(([appSdk, authSdk, firestoreSdk, storageSdk]) => {
        const app = appSdk.initializeApp(cfg)
        const auth = authSdk.getAuth(app)
        return {
          fb: {
            app,
            auth,
            db: firestoreSdk.getFirestore(app),
            storage: storageSdk.getStorage(app),
            googleProvider: new authSdk.GoogleAuthProvider(),
          },
          authSdk,
          firestoreSdk,
          storageSdk,
        }
      })
      .catch((error) => {
        firebasePromise = undefined
        throw error
      })
  }
  return firebasePromise
}
