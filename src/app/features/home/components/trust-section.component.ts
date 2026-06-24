import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, BookOpen, Lock, GraduationCap, Handshake } from 'lucide-angular';
import { InViewDirective } from '../../../shared/directives/in-view.directive';
import { trigger, style, animate, transition } from '@angular/animations';

@Component({
  selector: 'app-trust-card',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, LucideAngularModule, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('500ms {{delay}}ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ], { params: { delay: 0 } })
    ])
  ],
  template: `
    <div
      appInView
      (inView)="isVisible = $event"
      [rootMargin]="'-50px'"
      class="p-6 rounded-2xl border border-border/50 bg-card/50"
    >
      @if (isVisible) {
        <div [@fadeUp]="{ value: true, params: { delay: index * 100 } }">
          <div class="w-11 h-11 rounded-xl bg-foreground/5 flex items-center justify-center mb-4">
            <lucide-icon [img]="item.icon" class="w-5 h-5 text-foreground/60"></lucide-icon>
          </div>
          <h3 class="text-base font-semibold mb-2">{{item.title}}</h3>
          <p class="text-sm text-muted-foreground leading-relaxed">{{item.desc}}</p>
        </div>
      }
    </div>
  `
})
export class TrustCardComponent {
  @Input() item: any;
  @Input() index: number = 0;
  isVisible = false;
}

@Component({
  selector: 'app-trust-section',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, TrustCardComponent, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('600ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <section class="py-32 px-6" id="about">
      <div class="max-w-7xl mx-auto">
        <div appInView (inView)="isHeaderVisible = $event" [rootMargin]="'-100px'" class="text-center mb-16">
          @if (isHeaderVisible) {
            <div [@fadeUp]="true">
              <span class="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4 block">Built on Trust</span>
              <h2 class="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4">
                Transparency at
                <br />Every Step.
              </h2>
            </div>
          }
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
          @for (item of trustItems; track item.title; let i = $index) {
            <app-trust-card [item]="item" [index]="i"></app-trust-card>
          }
        </div>
      </div>
    </section>
  `
})
export class TrustSectionComponent {
  isHeaderVisible = false;

  trustItems = [
    { icon: BookOpen, title: "Based on Pakistani Law", desc: "All guidance references the Constitution of Pakistan, PPC, CrPC, and relevant statutes." },
    { icon: Lock, title: "Privacy First", desc: "Your conversations are private. We don't store or share your legal queries with anyone." },
    { icon: GraduationCap, title: "Educational Guidance", desc: "This is educational guidance — not legal representation. We help you understand, not replace lawyers." },
    { icon: Handshake, title: "AI + Human Collaboration", desc: "We empower you with knowledge so you can work effectively with real lawyers when needed." }
  ];
}
