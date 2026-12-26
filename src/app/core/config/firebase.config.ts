import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { environment } from '../../../environments/environment';

const REQUIRED = ['apiKey', 'authDomain', 'projectId', 'appId'] as const;

/** Firebase is optional: without config the app runs in guest mode. */
export function isFirebaseConfigured(): boolean {
  const cfg = environment.firebase as Record<string, string>;
  return REQUIRED.every((k) => !!cfg[k] && !/^your[_-]/i.test(cfg[k]) && !/YOUR_FIREBASE/.test(cfg[k]));
}

let auth: Auth | null = null;

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured()) return null;
  if (!auth) {
    const app: FirebaseApp = getApps()[0] ?? initializeApp(environment.firebase);
    auth = getAuth(app);
  }
  return auth;
}
