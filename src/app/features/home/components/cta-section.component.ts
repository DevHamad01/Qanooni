import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, ArrowRight } from 'lucide-angular';
import { InViewDirective } from '../../../shared/directives/in-view.directive';
import { trigger, style, animate, transition } from '@angular/animations';

@Component({
  selector: 'app-cta-section',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, RouterLink, LucideAngularModule, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('600ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <section class="py-32 px-6">
      <div appInView (inView)="isVisible = $event" [rootMargin]="'-100px'" class="max-w-4xl mx-auto text-center">
        @if (isVisible) {
          <div [@fadeUp]="true">
            <h2 class="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-6">
              Your Rights Matter.
              <br />
              <span class="text-muted-foreground">Start Understanding Them.</span>
            </h2>
            <p class="text-lg text-muted-foreground max-w-xl mx-auto mb-10">
              It takes one conversation to understand your legal standing. Start now — it's free.
            </p>
            <a
              routerLink="/chat"
              class="group inline-flex items-center gap-2 px-8 py-4 text-sm font-medium bg-foreground text-background rounded-full hover:opacity-90 transition-all duration-300"
            >
              Talk to Qanoon AI
              <lucide-icon [img]="ArrowRightIcon" class="w-4 h-4 group-hover:translate-x-0.5 transition-transform"></lucide-icon>
            </a>
          </div>
        }
      </div>
    </section>
  `
})
export class CTASectionComponent {
  readonly ArrowRightIcon = ArrowRight;
  isVisible = false;
}
