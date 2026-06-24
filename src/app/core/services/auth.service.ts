import { Injectable, signal, computed, inject } from '@angular/core';
import { ApiService } from './api.service';
import { appParams } from '../config/app-params';
import { initializeFirebase, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, GoogleAuthProvider } from '../config/firebase.config';
import { User as FirebaseUser, updateProfile } from 'firebase/auth';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'lawyer' | 'client' | 'admin';
  avatar?: string;
}

export interface AuthError {
  type: string;
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiService = inject(ApiService);

  private readonly currentUser = signal<User | null>(null);
  private readonly firebaseUser = signal<FirebaseUser | null>(null);
  
  // React state equivalents
  readonly isLoadingAuth = signal<boolean>(true);
  readonly isLoadingPublicSettings = signal<boolean>(true);
  readonly authError = signal<AuthError | null>(null);
  readonly authChecked = signal<boolean>(false);
  readonly appPublicSettings = signal<any>(null);

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly isLawyer = computed(() => this.currentUser()?.role === 'lawyer');
  readonly isAdmin = computed(() => this.currentUser()?.role === 'admin');

  constructor() {
    this.initializeFirebaseAuth();
    this.checkAppState();
  }

  private initializeFirebaseAuth() {
    try {
      const { auth } = initializeFirebase();
      
      onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          this.firebaseUser.set(firebaseUser);
          this.currentUser.set({
            id: firebaseUser.uid,
            name: firebaseUser.displayName || 'User',
            email: firebaseUser.email || '',
            role: 'client',
            avatar: firebaseUser.photoURL || undefined
          });
        } else {
          this.firebaseUser.set(null);
          this.currentUser.set(null);
        }
        this.isLoadingAuth.set(false);
        this.authChecked.set(true);
      }, (error) => {
        console.error('Firebase auth error:', error);
        this.authError.set({ type: 'firebase_error', message: error.message });
        this.isLoadingAuth.set(false);
        this.authChecked.set(true);
      });
    } catch (error) {
      console.error('Firebase initialization error:', error);
      this.isLoadingAuth.set(false);
      this.authChecked.set(true);
    }
  }

  async checkAppState() {
    try {
      this.isLoadingPublicSettings.set(true);
      this.authError.set(null);
      
      const config = {
        headers: {
          'X-App-Id': appParams.appId,
          ...(appParams.token ? { Authorization: `Bearer ${appParams.token}` } : {})
        }
      };
      
      try {
        // MOCK BACKEND RESPONSES FOR UI TESTING
        const publicSettings = {
           appName: 'Lawyer.ai',
           isPublic: true,
           theme: 'light'
        };
        // await this.apiService.get(`/api/apps/public/prod/public-settings/by-id/${appParams.appId}`, config);
        
        this.appPublicSettings.set(publicSettings);
        this.isLoadingPublicSettings.set(false);
      } catch (appError: any) {
        console.error('App state check failed:', appError);
        
        if (appError.response?.status === 403 && appError.response?.data?.extra_data?.reason) {
          const reason = appError.response.data.extra_data.reason;
          if (reason === 'auth_required') {
            this.authError.set({ type: 'auth_required', message: 'Authentication required' });
          } else if (reason === 'user_not_registered') {
            this.authError.set({ type: 'user_not_registered', message: 'User not registered for this app' });
          } else {
            this.authError.set({ type: reason, message: appError.message });
          }
        } else {
          this.authError.set({ type: 'unknown', message: appError.message || 'Failed to load app' });
        }
        this.isLoadingPublicSettings.set(false);
      }
    } catch (error: any) {
      console.error('Unexpected error:', error);
      this.authError.set({ type: 'unknown', message: error.message || 'An unexpected error occurred' });
      this.isLoadingPublicSettings.set(false);
    }
  }

  async signInWithGoogle() {
    try {
      const { auth } = initializeFirebase();
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      return result.user;
    } catch (error: any) {
      console.error('Google sign-in error:', error);
      throw error;
    }
  }

  async signInWithEmail(email: string, password: string) {
    try {
      const { auth } = initializeFirebase();
      const result = await signInWithEmailAndPassword(auth, email, password);
      return result.user;
    } catch (error: any) {
      console.error('Email sign-in error:', error);
      throw error;
    }
  }

  async signUpWithEmail(email: string, password: string, name: string) {
    try {
      const { auth } = initializeFirebase();
      const result = await createUserWithEmailAndPassword(auth, email, password);
      // Update display name
      if (result.user) {
        await updateProfile(result.user, { displayName: name });
      }
      return result.user;
    } catch (error: any) {
      console.error('Email sign-up error:', error);
      throw error;
    }
  }

  async logout(shouldRedirect = true): Promise<void> {
    try {
      const { auth } = initializeFirebase();
      await signOut(auth);
      this.currentUser.set(null);
      this.firebaseUser.set(null);
      if (shouldRedirect) {
        this.apiService.logout();
        window.location.href = '/';
      } else {
        this.apiService.logout();
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  navigateToLogin(): void {
    window.location.href = '/auth/login';
  }

  updateUser(updates: Partial<User>): void {
    const current = this.currentUser();
    if (current) {
      this.currentUser.set({ ...current, ...updates });
    }
  }
}
