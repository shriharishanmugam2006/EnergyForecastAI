import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, Auth, User } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import firebaseConfigJson from '../firebase-applet-config.json';

const getEnvVal = (val: any) => (typeof val === 'string' && val.trim().length > 0 && val !== 'undefined' ? val.trim() : null);

const firebaseConfig = {
  apiKey: getEnvVal(import.meta.env.VITE_FIREBASE_API_KEY) || firebaseConfigJson.apiKey,
  authDomain: getEnvVal(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) || firebaseConfigJson.authDomain,
  projectId: getEnvVal(import.meta.env.VITE_FIREBASE_PROJECT_ID) || firebaseConfigJson.projectId,
  storageBucket: getEnvVal(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) || firebaseConfigJson.storageBucket,
  messagingSenderId: getEnvVal(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID) || firebaseConfigJson.messagingSenderId,
  appId: getEnvVal(import.meta.env.VITE_FIREBASE_APP_ID) || firebaseConfigJson.appId
};

let initializedApp: FirebaseApp;
try {
  initializedApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
} catch (e) {
  console.warn("Firebase app initialization notice:", e);
  initializedApp = getApp();
}

export const app: FirebaseApp = initializedApp;

let initializedAuth: Auth;
try {
  initializedAuth = getAuth(app);
} catch (e) {
  console.warn("Firebase auth initialization notice:", e);
  initializedAuth = null as any;
}

export const auth: Auth = initializedAuth;

let initializedDb: Firestore | null = null;
try {
  initializedDb = getFirestore(app, firebaseConfigJson.firestoreDatabaseId || undefined);
} catch (e) {
  console.warn("Firebase firestore initialization notice:", e);
}

export const db: Firestore = initializedDb!;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogleFirebase() {
  if (!auth) {
    throw new Error('Firebase Auth is not initialized.');
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    const idToken = await result.user.getIdToken();
    return { user: result.user, idToken };
  } catch (err: any) {
    console.warn('Firebase signInWithPopup error:', err);
    throw err;
  }
}

export async function signOutFirebase() {
  if (auth) {
    await signOut(auth).catch(() => {});
  }
}

export async function getFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  if (!auth) return null;
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  try {
    return await currentUser.getIdToken(forceRefresh);
  } catch (_e) {
    return null;
  }
}

export function onAuthStateChangedListener(callback: (user: User | null) => void) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

