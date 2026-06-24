import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Sparkles, FileText, Users, Languages } from 'lucide-angular';
import { InViewDirective } from '../../../shared/directives/in-view.directive';
import { trigger, style, animate, transition } from '@angular/animations';

@Component({
  selector: 'app-solution-card',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, LucideAngularModule, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(30px)' }),
        animate('600ms {{delay}}ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ], { params: { delay: 0 } })
    ])
  ],
  template: `
    <div
      appInView
      (inView)="isVisible = $event"
      [rootMargin]="'-50px'"
      class="group flex gap-4 p-6 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm hover:border-border hover:shadow-lg transition-all duration-300"
    >
      @if (isVisible) {
        <div [@fadeUp]="{ value: true, params: { delay: index * 100 } }">
          <div class="w-12 h-12 rounded-xl bg-foreground/5 flex items-center justify-center shrink-0 group-hover:bg-foreground/10 transition-colors">
            <lucide-icon [img]="item.icon" class="w-5 h-5 text-foreground/60"></lucide-icon>
          </div>
          <div>
            <h3 class="text-base font-semibold mb-1">{{item.title}}</h3>
            <p class="text-sm text-muted-foreground leading-relaxed">{{item.desc}}</p>
          </div>
        </div>
      }
    </div>
  `
})
export class SolutionCardComponent {
  @Input() item: any;
  @Input() index: number = 0;
  isVisible = false;
}

@Component({
  selector: 'app-solution-section',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, SolutionCardComponent, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('600ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <section class="py-32 px-6 relative" id="solution">
      <div class="absolute inset-0 bg-gradient-to-b from-transparent via-secondary/30 to-transparent"></div>
      <div class="max-w-7xl mx-auto relative z-10">
        <div appInView (inView)="isHeaderVisible = $event" [rootMargin]="'-100px'" class="text-center mb-20">
          @if (isHeaderVisible) {
            <div [@fadeUp]="true">
              <span class="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4 block">The Solution</span>
              <h2 class="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4">
                AI That Speaks
                <br />Your Language.
              </h2>
              <p class="text-muted-foreground max-w-xl mx-auto text-lg">
                Qanoon AI makes legal guidance accessible to every Pakistani citizen.
              </p>
            </div>
          }
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          @for (item of solutions; track item.title; let i = $index) {
            <app-solution-card [item]="item" [index]="i"></app-solution-card>
          }
        </div>
      </div>
    </section>
  `
})
export class SolutionSectionComponent {
  isHeaderVisible = false;

  solutions = [
    { icon: Sparkles, title: "Explain Laws Simply", desc: "Complex legal jargon translated into everyday language anyone can understand." },
    { icon: FileText, title: "Summarize Legal Notices", desc: "Upload any legal document and get a clear, actionable summary in minutes." },
    { icon: Users, title: "Prepare for Lawyers", desc: "Know what questions to ask and what documents to bring to your lawyer." },
    { icon: Languages, title: "Urdu & Roman Urdu", desc: "Communicate naturally in Urdu, Roman Urdu, or English — the AI understands all." },
  ];
}
