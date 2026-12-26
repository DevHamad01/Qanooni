import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, Scale } from 'lucide-angular';

@Component({
  selector: 'app-auth-card',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="min-h-screen w-full bg-background flex flex-col items-center justify-center pt-20 pb-12 px-4">
      <div class="w-full sm:max-w-md">
        <div class="text-center mb-6">
          <a routerLink="/" class="inline-flex w-11 h-11 rounded-xl bg-foreground items-center justify-center mb-4" aria-label="Home">
            <lucide-icon [img]="ScaleIcon" class="w-5 h-5 text-background"></lucide-icon>
          </a>
          <h1 class="text-2xl font-bold tracking-tight">{{ heading() }}</h1>
          <p class="text-sm text-muted-foreground mt-1">{{ subheading() }}</p>
        </div>
        <div class="bg-card py-8 px-5 shadow-sm rounded-2xl sm:px-8 border border-border/50">
          <ng-content></ng-content>
        </div>
      </div>
    </div>
  `,
})
export class AuthCardComponent {
  readonly heading = input('');
  readonly subheading = input('');
  readonly ScaleIcon = Scale;
}
