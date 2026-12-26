import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, authErrorMessage } from '../../../core/services/auth.service';
import { AuthCardComponent } from '../shared/auth-card.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [RouterLink, FormsModule, AuthCardComponent],
  template: `
    <app-auth-card heading="Create your account" subheading="Save your legal conversations securely">
      @if (!auth.firebaseEnabled) {
        <p class="text-sm text-muted-foreground text-center mb-5">Accounts are not enabled on this deployment. You can use every feature as a guest.</p>
        <button (click)="guest()" class="w-full py-2.5 rounded-lg bg-foreground text-background text-sm font-medium hover:opacity-90">Continue as guest</button>
      } @else {
        <button (click)="google()" [disabled]="busy()"
          class="w-full flex items-center justify-center gap-3 px-4 py-2.5 border border-border/60 rounded-lg bg-background hover:bg-secondary transition-colors disabled:opacity-50">
          <svg class="w-5 h-5" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/><path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/><path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/><path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/></svg>
          <span class="text-sm font-medium">Sign up with Google</span>
        </button>

        <div class="relative my-6"><div class="absolute inset-0 flex items-center"><div class="w-full border-t border-border/50"></div></div>
          <div class="relative flex justify-center text-xs"><span class="px-2 bg-card text-muted-foreground">or with email</span></div></div>

        <form class="space-y-4" (ngSubmit)="submit()" #f="ngForm">
          <div>
            <label for="name" class="block text-sm font-medium mb-1">Full name</label>
            <input id="name" name="name" type="text" autocomplete="name" required [(ngModel)]="name"
              class="block w-full px-3 py-2 border border-border/60 rounded-lg bg-background text-sm outline-none focus:border-foreground/40" />
          </div>
          <div>
            <label for="email" class="block text-sm font-medium mb-1">Email</label>
            <input id="email" name="email" type="email" autocomplete="email" required [(ngModel)]="email"
              class="block w-full px-3 py-2 border border-border/60 rounded-lg bg-background text-sm outline-none focus:border-foreground/40" />
          </div>
          <div>
            <label for="password" class="block text-sm font-medium mb-1">Password</label>
            <input id="password" name="password" type="password" autocomplete="new-password" required minlength="6" [(ngModel)]="password"
              class="block w-full px-3 py-2 border border-border/60 rounded-lg bg-background text-sm outline-none focus:border-foreground/40" />
            <p class="mt-1 text-xs text-muted-foreground">At least 6 characters.</p>
          </div>
          @if (error()) {<p class="text-sm text-destructive text-center" role="alert">{{ error() }}</p>}
          <button type="submit" [disabled]="busy() || !f.valid"
            class="w-full py-2.5 rounded-lg bg-foreground text-background text-sm font-medium hover:opacity-90 disabled:opacity-50">
            {{ busy() ? 'Creating account…' : 'Create account' }}
          </button>
        </form>
        <p class="mt-6 text-center text-sm text-muted-foreground">Already have an account? <a routerLink="/auth/login" [queryParams]="{ returnUrl: returnUrl }" class="text-foreground font-medium hover:underline">Sign in</a></p>
      }
    </app-auth-card>
  `,
})
export class RegisterComponent {
  readonly auth = inject(AuthService);
  private router = inject(Router);
  readonly returnUrl = inject(ActivatedRoute).snapshot.queryParamMap.get('returnUrl') || '/chat';

  name = '';
  email = '';
  password = '';
  readonly busy = signal(false);
  readonly error = signal('');

  async google() {
    await this.run(() => this.auth.signInWithGoogle());
  }

  async submit() {
    await this.run(() => this.auth.signUpWithEmail(this.email.trim(), this.password, this.name.trim()));
  }

  guest() {
    this.auth.continueAsGuest();
    void this.router.navigateByUrl(this.returnUrl);
  }

  private async run(fn: () => Promise<unknown>) {
    this.busy.set(true);
    this.error.set('');
    try {
      await fn();
      await this.router.navigateByUrl(this.returnUrl);
    } catch (e) {
      this.error.set(authErrorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
