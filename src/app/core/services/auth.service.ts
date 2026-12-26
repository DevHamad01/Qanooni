import { Injectable, computed, signal } from '@angular/core';
import {
  GoogleAuthProvider,
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { getFirebaseAuth, isFirebaseConfigured } from '../config/firebase.config';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  isGuest: boolean;
}

const GUEST_ID_KEY = 'qanoon_guest_id';
const GUEST_MODE_KEY = 'qanoon_guest_mode';

function randomId(): string {
  return (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, '');
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly firebaseEnabled = isFirebaseConfigured();

  private readonly currentUser = signal<User | null>(null);
  private firebaseUser: FirebaseUser | null = null;
  private readyResolve!: () => void;

  /** Resolves once the initial auth state is known (used by the route guard). */
  readonly ready: Promise<void> = new Promise((resolve) => (this.readyResolve = resolve));
  readonly isLoadingAuth = signal(true);

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly isGuest = computed(() => this.currentUser()?.isGuest ?? false);

  constructor() {
    const auth = getFirebaseAuth();
    if (!auth) {
      // No Firebase configured: everyone is a guest identified by a random, locally stored id.
      this.setGuest();
      this.finishLoading();
      return;
    }
    onAuthStateChanged(
      auth,
      (fbUser) => {
        this.firebaseUser = fbUser;
        if (fbUser) {
          localStorage.removeItem(GUEST_MODE_KEY);
          this.currentUser.set({
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
            email: fbUser.email || '',
            avatar: fbUser.photoURL || undefined,
            isGuest: false,
          });
        } else if (localStorage.getItem(GUEST_MODE_KEY) === '1') {
          this.setGuest();
        } else {
          this.currentUser.set(null);
        }
        this.finishLoading();
      },
      (error) => {
        console.error('Firebase auth error', error);
        this.currentUser.set(null);
        this.finishLoading();
      },
    );
  }

  private finishLoading() {
    this.isLoadingAuth.set(false);
    this.readyResolve();
  }

  get guestId(): string {
    let id = localStorage.getItem(GUEST_ID_KEY);
    if (!id) {
      id = randomId();
      localStorage.setItem(GUEST_ID_KEY, id);
    }
    return id;
  }

  private setGuest() {
    this.currentUser.set({ id: `guest-${this.guestId}`, name: 'Guest', email: '', isGuest: true });
  }

  continueAsGuest() {
    localStorage.setItem(GUEST_MODE_KEY, '1');
    this.setGuest();
  }

  /** Firebase ID token for the backend (null for guests). Refreshed automatically by the SDK. */
  async getIdToken(): Promise<string | null> {
    return this.firebaseUser ? this.firebaseUser.getIdToken() : null;
  }

  async signInWithGoogle() {
    const auth = this.requireAuth();
    return (await signInWithPopup(auth, new GoogleAuthProvider())).user;
  }

  async signInWithEmail(email: string, password: string) {
    return (await signInWithEmailAndPassword(this.requireAuth(), email, password)).user;
  }

  async signUpWithEmail(email: string, password: string, name: string) {
    const result = await createUserWithEmailAndPassword(this.requireAuth(), email, password);
    await updateProfile(result.user, { displayName: name });
    this.currentUser.update((u) => (u ? { ...u, name } : u));
    return result.user;
  }

  async logout(): Promise<void> {
    localStorage.removeItem(GUEST_MODE_KEY);
    const auth = getFirebaseAuth();
    if (auth) {
      await signOut(auth);
      this.currentUser.set(null);
    } else {
      this.setGuest();
    }
  }

  private requireAuth() {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error('Sign-in is not configured for this deployment. Continue as a guest instead.');
    return auth;
  }
}

/** Human-readable messages for Firebase auth error codes. */
export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/email-already-in-use': 'An account with this email already exists. Try signing in.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/popup-closed-by-user': 'The sign-in window was closed before finishing.',
    'auth/network-request-failed': 'Network error. Check your internet connection.',
  };
  return map[code] ?? (error as Error)?.message ?? 'Something went wrong. Please try again.';
}
