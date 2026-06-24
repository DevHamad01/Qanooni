import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { environment } from '../../../environments/environment';

const firebaseConfig = {
  apiKey: environment.firebase.apiKey,
  authDomain: environment.firebase.authDomain,
  projectId: environment.firebase.projectId,
  storageBucket: environment.firebase.storageBucket,
  messagingSenderId: environment.firebase.messagingSenderId,
  appId: environment.firebase.appId,
  measurementId: environment.firebase.measurementId
};

function validateFirebaseConfig(config: Record<string, string | undefined>) {
  const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
  const missingKeys = requiredKeys.filter((key) => !config[key]);
  if (missingKeys.length) {
    throw new Error(`Firebase config is missing required values: ${missingKeys.join(', ')}`);
  }

  const placeholderEntry = Object.entries(config).find(([, value]) =>
    typeof value === 'string' && /YOUR_FIREBASE_|YOUR_FIREBASE|your_firebase|your-firebase|YOUR_FIREBASE_API_KEY|YOUR_FIREBASE_AUTH_DOMAIN|YOUR_FIREBASE_PROJECT_ID|YOUR_FIREBASE_APP_ID/.test(value)
  );
  if (placeholderEntry) {
    throw new Error(`Firebase config contains a placeholder value for '${placeholderEntry[0]}'. Replace it with the actual Firebase config from the Firebase console.`);
  }
}

let app: FirebaseApp;
let auth: Auth;

export function initializeFirebase() {
  validateFirebaseConfig(firebaseConfig);

  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
  } else {
    app = getApps()[0];
    auth = getAuth(app);
  }
  return { app, auth };
}

export { auth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged };
