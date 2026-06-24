import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, AlertTriangle, DollarSign, ShieldOff, HelpCircle } from 'lucide-angular';
import { InViewDirective } from '../../../shared/directives/in-view.directive';
import { trigger, style, animate, transition } from '@angular/animations';

@Component({
  selector: 'app-problem-card',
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
      class="group relative p-6 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm hover:border-border transition-all duration-300 hover:shadow-lg"
    >
      @if (isVisible) {
        <div [@fadeUp]="{ value: true, params: { delay: index * 100 } }">
          <div class="w-11 h-11 rounded-xl bg-foreground/5 flex items-center justify-center mb-4 group-hover:bg-foreground/10 transition-colors">
            <lucide-icon [img]="problem.icon" class="w-5 h-5 text-foreground/60"></lucide-icon>
          </div>
          <h3 class="text-base font-semibold mb-2">{{problem.title}}</h3>
          <p class="text-sm text-muted-foreground leading-relaxed">{{problem.description}}</p>
        </div>
      }
    </div>
  `
})
export class ProblemCardComponent {
  @Input() problem: any;
  @Input() index: number = 0;
  isVisible = false;
}

@Component({
  selector: 'app-problem-section',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, ProblemCardComponent, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('600ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <section class="py-32 px-6" id="problem">
      <div class="max-w-7xl mx-auto">
        <div appInView (inView)="isHeaderVisible = $event" [rootMargin]="'-100px'" class="text-center mb-16">
          @if (isHeaderVisible) {
            <div [@fadeUp]="true">
              <span class="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4 block">The Problem</span>
              <h2 class="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4">
                Justice Shouldn't Be
                <br />a Privilege.
              </h2>
              <p class="text-muted-foreground max-w-xl mx-auto text-lg">
                Millions of Pakistanis face legal challenges every day without knowing where to turn.
              </p>
            </div>
          }
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          @for (problem of problems; track problem.title; let i = $index) {
            <app-problem-card [problem]="problem" [index]="i"></app-problem-card>
          }
        </div>
      </div>
    </section>
  `
})
export class ProblemSectionComponent {
  isHeaderVisible = false;

  problems = [
    {
      icon: HelpCircle,
      title: "Don't Know Their Rights",
      description: "Most citizens are unaware of the legal protections available to them under Pakistani law."
    },
    {
      icon: ShieldOff,
      title: "Get Manipulated",
      description: "Without legal knowledge, people are exploited by landlords, employers, and even authorities."
    },
    {
      icon: AlertTriangle,
      title: "Fear the Legal System",
      description: "Complex procedures and intimidating language keep people from seeking the justice they deserve."
    },
    {
      icon: DollarSign,
      title: "Can't Afford Consultation",
      description: "Quality legal advice is expensive and inaccessible for the majority of Pakistan's population."
    }
  ];
}
