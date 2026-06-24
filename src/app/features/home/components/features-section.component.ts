import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, MessageCircle, Mic, Languages, FileSearch, FileWarning, Home, Heart, ShieldAlert, Lightbulb } from 'lucide-angular';
import { InViewDirective } from '../../../shared/directives/in-view.directive';
import { trigger, style, animate, transition } from '@angular/animations';

@Component({
  selector: 'app-feature-card',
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
      [rootMargin]="'-30px'"
      class="group relative text-center p-6 rounded-2xl border border-transparent hover:border-border/50 hover:bg-card/50 hover:shadow-lg transition-all duration-300"
    >
      @if (isVisible) {
        <div [@fadeUp]="{ value: true, params: { delay: index * 50 } }">
          <div class="w-12 h-12 rounded-2xl bg-foreground/5 flex items-center justify-center mx-auto mb-4 group-hover:bg-foreground/10 transition-colors">
            <lucide-icon [img]="feature.icon" class="w-5 h-5 text-foreground/60"></lucide-icon>
          </div>
          <h3 class="text-sm font-semibold mb-1.5">{{feature.title}}</h3>
          <p class="text-xs text-muted-foreground leading-relaxed">{{feature.desc}}</p>
        </div>
      }
    </div>
  `
})
export class FeatureCardComponent {
  @Input() feature: any;
  @Input() index: number = 0;
  isVisible = false;
}

@Component({
  selector: 'app-features-section',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, FeatureCardComponent, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('600ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <section class="py-32 px-6" id="features">
      <div class="max-w-7xl mx-auto">
        <div appInView (inView)="isHeaderVisible = $event" [rootMargin]="'-100px'" class="text-center mb-16">
          @if (isHeaderVisible) {
            <div [@fadeUp]="true">
              <span class="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4 block">Features</span>
              <h2 class="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4">
                Everything You Need.
                <br />Nothing You Don't.
              </h2>
            </div>
          }
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-2">
          @for (f of features; track f.title; let i = $index) {
            <app-feature-card [feature]="f" [index]="i"></app-feature-card>
          }
        </div>
      </div>
    </section>
  `
})
export class FeaturesSectionComponent {
  isHeaderVisible = false;

  features = [
    { icon: MessageCircle, title: "AI Legal Chat", desc: "Get instant legal guidance through natural conversation." },
    { icon: Mic, title: "Voice Conversations", desc: "Speak naturally — the AI listens and responds." },
    { icon: Languages, title: "Urdu & Roman Urdu", desc: "Full support for Urdu, Roman Urdu, and English." },
    { icon: FileSearch, title: "FIR Understanding", desc: "Know your rights during FIR filing and police procedures." },
    { icon: FileWarning, title: "Legal Notice Analysis", desc: "Upload legal notices and get simplified explanations." },
    { icon: Home, title: "Property Dispute Help", desc: "Navigate property laws, tenant rights, and dispute resolution." },
    { icon: Heart, title: "Family Law Guidance", desc: "Understand marriage, divorce, custody, and inheritance laws." },
    { icon: ShieldAlert, title: "Cybercrime Awareness", desc: "Learn about PECA and digital rights protection." },
    { icon: Lightbulb, title: "Smart Suggestions", desc: "Get recommended next steps and document checklists." },
  ];
}
