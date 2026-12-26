import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, Scale } from 'lucide-angular';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="min-h-screen flex items-center justify-center px-6 pt-16">
      <div class="text-center max-w-md">
        <div class="w-14 h-14 rounded-2xl bg-foreground mx-auto mb-6 flex items-center justify-center">
          <lucide-icon [img]="ScaleIcon" class="w-6 h-6 text-background"></lucide-icon>
        </div>
        <p class="text-sm font-semibold text-muted-foreground mb-2">404</p>
        <h1 class="text-3xl font-bold tracking-tight mb-3">Page not found</h1>
        <p class="text-muted-foreground mb-8">The page you're looking for doesn't exist or has moved.</p>
        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          <a routerLink="/" class="px-6 py-2.5 text-sm font-medium bg-foreground text-background rounded-full hover:opacity-90">Go home</a>
          <a routerLink="/chat" class="px-6 py-2.5 text-sm font-medium border border-border rounded-full hover:bg-secondary">Ask Qanoon AI</a>
        </div>
      </div>
    </div>
  `,
})
export class NotFoundComponent {
  readonly ScaleIcon = Scale;
}
