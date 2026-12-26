import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { LogIn, LogOut, LucideAngularModule, Menu, Scale, X } from 'lucide-angular';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

interface NavLink {
  label: string;
  path: string;
  fragment?: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LucideAngularModule],
  template: `
    <nav class="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      [class]="solid() ? 'bg-background/85 backdrop-blur-xl border-b border-border/50 shadow-sm' : 'bg-transparent border-b border-transparent'"
      aria-label="Main">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <a routerLink="/" class="flex items-center gap-2.5 shrink-0" aria-label="Qanoon AI home">
          <div class="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center">
            <lucide-icon [img]="ScaleIcon" class="w-4 h-4 text-background"></lucide-icon>
          </div>
          <span class="font-semibold text-lg tracking-tight">Qanoon AI</span>
        </a>

        <div class="hidden md:flex items-center gap-7">
          @for (link of links; track link.label) {
            <a [routerLink]="link.path" [fragment]="link.fragment" routerLinkActive="!text-foreground font-medium"
              [routerLinkActiveOptions]="{ exact: !!link.fragment }"
              class="text-sm text-muted-foreground hover:text-foreground transition-colors">{{ link.label }}</a>
          }
        </div>

        <div class="hidden md:flex items-center gap-2">
          <a routerLink="/scan" routerLinkActive="bg-secondary" class="px-4 py-2 text-sm font-medium border border-border rounded-full hover:bg-secondary transition-colors">Analyse document</a>
          <a routerLink="/chat" class="px-4 py-2 text-sm font-medium bg-foreground text-background rounded-full hover:opacity-90 transition-opacity">Ask Qanoon AI</a>
          @if (auth.isAuthenticated() && !auth.isGuest()) {
            <button (click)="logout()" class="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors" [title]="'Signed in as ' + auth.user()?.email">
              @if (auth.user()?.avatar) {
                <img [src]="auth.user()!.avatar" alt="" class="w-6 h-6 rounded-full" referrerpolicy="no-referrer" />
              } @else {
                <span class="w-6 h-6 rounded-full bg-secondary text-[10px] font-semibold flex items-center justify-center text-foreground">{{ initials() }}</span>
              }
              <lucide-icon [img]="LogOutIcon" class="w-4 h-4"></lucide-icon>
            </button>
          } @else if (auth.firebaseEnabled) {
            <a routerLink="/auth/login" class="flex items-center gap-1.5 px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <lucide-icon [img]="LogInIcon" class="w-4 h-4"></lucide-icon>Sign in
            </a>
          }
        </div>

        <button class="md:hidden p-2 -mr-2" (click)="mobileOpen.set(!mobileOpen())" [attr.aria-expanded]="mobileOpen()" aria-label="Toggle menu">
          <lucide-icon [img]="mobileOpen() ? XIcon : MenuIcon" class="w-5 h-5"></lucide-icon>
        </button>
      </div>

      @if (mobileOpen()) {
        <div class="md:hidden bg-background border-b border-border shadow-lg">
          <div class="px-6 py-4 space-y-1">
            @for (link of links; track link.label) {
              <a [routerLink]="link.path" [fragment]="link.fragment" (click)="mobileOpen.set(false)" class="block text-sm text-muted-foreground hover:text-foreground py-2">{{ link.label }}</a>
            }
            <div class="pt-3 space-y-2">
              <a routerLink="/scan" (click)="mobileOpen.set(false)" class="block w-full text-center px-5 py-2.5 text-sm font-medium border border-border rounded-full">Analyse document</a>
              <a routerLink="/chat" (click)="mobileOpen.set(false)" class="block w-full text-center px-5 py-2.5 text-sm font-medium bg-foreground text-background rounded-full">Ask Qanoon AI</a>
              @if (auth.isAuthenticated() && !auth.isGuest()) {
                <button (click)="logout(); mobileOpen.set(false)" class="block w-full text-center px-5 py-2 text-sm text-muted-foreground">Sign out ({{ auth.user()?.email }})</button>
              } @else if (auth.firebaseEnabled) {
                <a routerLink="/auth/login" (click)="mobileOpen.set(false)" class="block w-full text-center px-5 py-2 text-sm text-muted-foreground">Sign in</a>
              }
            </div>
          </div>
        </div>
      }
    </nav>
  `,
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  private router = inject(Router);

  readonly scrolled = signal(false);
  readonly mobileOpen = signal(false);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  readonly solid = computed(() => this.scrolled() || this.mobileOpen() || !/^\/(#.*)?$/.test(this.url().split('?')[0]));
  readonly initials = computed(() =>
    (this.auth.user()?.name ?? 'U')
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase(),
  );

  readonly links: NavLink[] = [
    { label: 'Features', path: '/', fragment: 'features' },
    { label: 'Law Library', path: '/laws' },
    { label: 'Find a Lawyer', path: '/lawyers' },
    { label: 'FAQ', path: '/', fragment: 'faq' },
  ];

  readonly ScaleIcon = Scale;
  readonly MenuIcon = Menu;
  readonly XIcon = X;
  readonly LogOutIcon = LogOut;
  readonly LogInIcon = LogIn;

  @HostListener('window:scroll')
  onScroll() {
    this.scrolled.set(window.scrollY > 20);
  }

  async logout() {
    await this.auth.logout();
    void this.router.navigateByUrl('/');
  }
}
