import { Component, HostListener, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { LucideAngularModule, Scale, Menu, X, LogOut } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule],
  animations: [
    trigger('slideDown', [
      transition(':enter', [
        style({ transform: 'translateY(-100%)' }),
        animate('600ms cubic-bezier(0.25, 0.46, 0.45, 0.94)', style({ transform: 'translateY(0)' }))
      ])
    ]),
    trigger('expandCollapse', [
      transition(':enter', [
        style({ height: '0', opacity: 0 }),
        animate('300ms ease-out', style({ height: '*', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('300ms ease-in', style({ height: '0', opacity: 0 }))
      ])
    ])
  ],
  template: `
    <nav
      [@slideDown]
      class="fixed top-0 left-0 right-0 z-50 transition-all duration-500"
      [class]="scrolled() ? 'bg-background/80 backdrop-blur-xl border-b border-border/50 shadow-sm' : 'bg-transparent'"
    >
      <div class="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <a routerLink="/" class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center">
            <lucide-icon [img]="ScaleIcon" class="w-4 h-4 text-background"></lucide-icon>
          </div>
          <span class="font-semibold text-lg tracking-tight">Qanoon AI</span>
        </a>

        <div class="hidden md:flex items-center gap-8">
          @for (link of navLinks; track link.label) {
            @if (link.isRoute) {
              <a [routerLink]="link.href" class="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200">
                {{ link.label }}
              </a>
            } @else {
              <a [href]="link.href" class="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200">
                {{ link.label }}
              </a>
            }
          }
        </div>

        <div class="hidden md:flex items-center gap-3">
          @if (authService.isAuthenticated()) {
            <a routerLink="/scan" class="px-5 py-2 text-sm font-medium border border-border rounded-full hover:bg-secondary transition-colors">
              Scan Document
            </a>
            <a routerLink="/chat" class="px-5 py-2 text-sm font-medium bg-foreground text-background rounded-full hover:opacity-90 transition-opacity">
              Start Free Chat
            </a>
            <button (click)="handleLogout()" class="flex items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              <lucide-icon [img]="LogOutIcon" class="w-4 h-4"></lucide-icon>
              Logout
            </button>
          } @else {
            <a routerLink="/auth/login" class="px-5 py-2 text-sm font-medium bg-foreground text-background rounded-full hover:opacity-90 transition-opacity">
              Login
            </a>
          }
        </div>

        <button class="md:hidden p-2" (click)="toggleMobileMenu()">
          @if (mobileOpen()) {
            <lucide-icon [img]="XIcon" class="w-5 h-5"></lucide-icon>
          } @else {
            <lucide-icon [img]="MenuIcon" class="w-5 h-5"></lucide-icon>
          }
        </button>
      </div>

      @if (mobileOpen()) {
        <div [@expandCollapse] class="md:hidden bg-background/95 backdrop-blur-xl border-b border-border overflow-hidden">
          <div class="px-6 py-4 space-y-3">
            @for (link of navLinks; track link.label) {
              @if (link.isRoute) {
                <a [routerLink]="link.href" (click)="mobileOpen.set(false)" class="block text-sm text-muted-foreground hover:text-foreground py-2">
                  {{ link.label }}
                </a>
              } @else {
                <a [href]="link.href" (click)="mobileOpen.set(false)" class="block text-sm text-muted-foreground hover:text-foreground py-2">
                  {{ link.label }}
                </a>
              }
            }
            @if (authService.isAuthenticated()) {
              <a routerLink="/scan" (click)="mobileOpen.set(false)" class="block w-full text-center px-5 py-2 text-sm font-medium border border-border rounded-full mb-2">
                Scan Document
              </a>
              <a routerLink="/chat" (click)="mobileOpen.set(false)" class="block w-full text-center px-5 py-2.5 text-sm font-medium bg-foreground text-background rounded-full mb-2">
                Start Free Chat
              </a>
              <button (click)="handleLogout(); mobileOpen.set(false)" class="block w-full text-center px-5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">
                Logout
              </button>
            } @else {
              <a routerLink="/auth/login" (click)="mobileOpen.set(false)" class="block w-full text-center px-5 py-2.5 text-sm font-medium bg-foreground text-background rounded-full">
                Login
              </a>
            }
          </div>
        </div>
      }
    </nav>
  `
})
export class NavbarComponent {
  scrolled = signal(false);
  mobileOpen = signal(false);
  authService = inject(AuthService);
  router = inject(Router);

  readonly ScaleIcon = Scale;
  readonly MenuIcon = Menu;
  readonly XIcon = X;
  readonly LogOutIcon = LogOut;

  navLinks = [
    { label: 'Features', href: '#features', isRoute: false },
    { label: 'Law Library', href: '/laws', isRoute: true },
    { label: 'Find a Lawyer', href: '/lawyers', isRoute: true },
    { label: 'FAQ', href: '#faq', isRoute: false },
  ];

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.scrolled.set(window.scrollY > 20);
  }

  toggleMobileMenu() {
    this.mobileOpen.update(v => !v);
  }

  handleLogout() {
    this.authService.logout();
  }
}
