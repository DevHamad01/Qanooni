import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  host: { class: 'contents' },
  template: `
    <div class="min-h-screen w-full bg-background flex flex-col items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div class="w-full sm:max-w-md">
        <div class="bg-card py-8 px-4 shadow sm:rounded-2xl sm:px-10 border border-border/50">
          <!-- Google Sign In -->
          <button
            (click)="signInWithGoogle()"
            [disabled]="isLoading()"
            class="w-full flex items-center justify-center gap-3 px-4 py-3 border border-border/50 rounded-lg bg-background hover:bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            @if (isLoading()) {
              <div class="w-5 h-5 border-2 border-foreground/30 border-t-foreground rounded-full animate-spin"></div>
            } @else {
              <svg class="w-5 h-5" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
                <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
                <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
                <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
              </svg>
            }
            <span class="text-sm font-medium text-foreground">
              {{ isLoading() ? 'Signing in...' : 'Continue with Google' }}
            </span>
          </button>

          <div class="mt-6">
            <div class="relative">
              <div class="absolute inset-0 flex items-center">
                <div class="w-full border-t border-border/50"></div>
              </div>
              <div class="relative flex justify-center text-sm">
                <span class="px-2 bg-card text-muted-foreground">
                  Or continue with email
                </span>
              </div>
            </div>
          </div>

          <form class="mt-6 space-y-6" (ngSubmit)="onSubmit()">
            <div>
              <label for="email" class="block text-sm font-medium text-foreground">
                Email address
              </label>
              <div class="mt-1">
                <input id="email" name="email" type="email" autocomplete="email" required
                       [(ngModel)]="email"
                       class="appearance-none block w-full px-3 py-2 border border-border/50 rounded-lg shadow-sm placeholder-muted-foreground focus:outline-none focus:ring-foreground focus:border-foreground sm:text-sm bg-background">
              </div>
            </div>

            <div>
              <label for="password" class="block text-sm font-medium text-foreground">
                Password
              </label>
              <div class="mt-1">
                <input id="password" name="password" type="password" autocomplete="current-password" required
                       [(ngModel)]="password"
                       class="appearance-none block w-full px-3 py-2 border border-border/50 rounded-lg shadow-sm placeholder-muted-foreground focus:outline-none focus:ring-foreground focus:border-foreground sm:text-sm bg-background">
              </div>
            </div>

            @if (errorMessage()) {
              <div class="text-sm text-red-500 text-center">
                {{ errorMessage() }}
              </div>
            }

            <div>
              <button type="submit"
                      [disabled]="isLoading()"
                      class="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-background bg-foreground hover:bg-foreground/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                {{ isLoading() ? 'Signing in...' : 'Sign in' }}
              </button>
            </div>
          </form>

          <div class="mt-6 text-center">
            <p class="text-sm text-muted-foreground">
              Don't have an account? <a routerLink="/auth/register" class="text-foreground font-medium hover:underline">Sign up</a>
            </p>
            <p class="mt-4 text-sm">
              <a routerLink="/" class="text-foreground font-medium hover:underline">← Back to home</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  email = '';
  password = '';
  isLoading = signal(false);
  errorMessage = signal('');

  private authService = inject(AuthService);
  private router = inject(Router);

  async signInWithGoogle() {
    try {
      this.isLoading.set(true);
      this.errorMessage.set('');
      await this.authService.signInWithGoogle();
      const urlParams = new URLSearchParams(window.location.search);
      const returnUrl = urlParams.get('returnUrl') || '/chat';
      this.router.navigateByUrl(returnUrl);
    } catch (error: any) {
      console.error('Google sign-in error:', error);
      this.errorMessage.set(error.message || 'Failed to sign in with Google');
    } finally {
      this.isLoading.set(false);
    }
  }

  async onSubmit() {
    try {
      this.isLoading.set(true);
      this.errorMessage.set('');
      await this.authService.signInWithEmail(this.email, this.password);
      const urlParams = new URLSearchParams(window.location.search);
      const returnUrl = urlParams.get('returnUrl') || '/chat';
      this.router.navigateByUrl(returnUrl);
    } catch (error: any) {
      console.error('Email sign-in error:', error);
      this.errorMessage.set(error.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
