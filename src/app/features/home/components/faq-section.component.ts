import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InViewDirective } from '../../../shared/directives/in-view.directive';
import { trigger, style, animate, transition } from '@angular/animations';

interface FAQ {
  q: string;
  a: string;
  expanded: boolean;
}

@Component({
  selector: 'app-faq-section',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('600ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ]),
    trigger('fadeUpDelayed', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('600ms 200ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ]),
    trigger('expandCollapse', [
      transition(':enter', [
        style({ height: '0', opacity: 0 }),
        animate('250ms ease-out', style({ height: '*', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('250ms ease-in', style({ height: '0', opacity: 0 }))
      ])
    ])
  ],
  template: `
    <section class="py-32 px-6 relative" id="faq">
      <div class="absolute inset-0 bg-gradient-to-b from-transparent via-secondary/30 to-transparent"></div>
      <div class="max-w-3xl mx-auto relative z-10">
        <div appInView (inView)="isHeaderVisible = $event" [rootMargin]="'-100px'" class="text-center mb-16">
          @if (isHeaderVisible) {
            <div [@fadeUp]="true">
              <span class="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4 block">FAQ</span>
              <h2 class="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4">
                Common Questions.
              </h2>
            </div>
          }
        </div>

        <div appInView (inView)="isContentVisible = $event" [rootMargin]="'-100px'">
          @if (isContentVisible) {
            <div [@fadeUpDelayed]="true" class="space-y-3">
              @for (faq of faqs; track faq.q; let i = $index) {
                <div
                  class="border border-border/50 rounded-2xl px-6 bg-card/50 backdrop-blur-sm transition-shadow"
                  [class.shadow-lg]="faq.expanded"
                >
                  <button
                    (click)="toggle(i)"
                    class="w-full text-left text-sm font-medium py-5 flex items-center justify-between"
                  >
                    {{ faq.q }}
                    <svg
                      class="w-4 h-4 text-muted-foreground shrink-0 ml-4 transition-transform duration-200"
                      [class.rotate-180]="faq.expanded"
                      xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                  @if (faq.expanded) {
                    <div [@expandCollapse] class="overflow-hidden">
                      <div class="text-sm text-muted-foreground leading-relaxed pb-5">
                        {{ faq.a }}
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      </div>
    </section>
  `
})
export class FAQSectionComponent {
  isHeaderVisible = false;
  isContentVisible = false;

  faqs: FAQ[] = [
    {
      q: "Is this a real lawyer?",
      a: "No. Qanoon AI is an AI-powered educational assistant. It helps you understand your legal rights and guides you on next steps, but it does not provide formal legal representation. We always recommend consulting a qualified lawyer for important legal matters.",
      expanded: false
    },
    {
      q: "Is my data private?",
      a: "Absolutely. Your conversations are private and encrypted. We do not share your data with any third party. Your legal queries are processed securely and we prioritize your privacy above everything else.",
      expanded: false
    },
    {
      q: "Can AI replace lawyers?",
      a: "No, and that's not our goal. Qanoon AI is designed to complement lawyers, not replace them. We help you understand your situation first so you can make informed decisions and work more effectively with legal professionals.",
      expanded: false
    },
    {
      q: "Does it support Urdu?",
      a: "Yes! Qanoon AI supports Urdu, Roman Urdu, and English. You can type or speak in whichever language you're most comfortable with, and the AI will respond accordingly.",
      expanded: false
    },
    {
      q: "Is this free?",
      a: "We offer free basic consultations so everyone can access legal awareness. Premium features with more detailed analysis and extended conversations may be available in the future.",
      expanded: false
    },
    {
      q: "What areas of law does it cover?",
      a: "Qanoon AI covers a wide range including property disputes, family law, cybercrime, FIR procedures, tenant rights, consumer rights, harassment laws, legal notices, contracts, and more — all within the context of Pakistani law.",
      expanded: false
    }
  ];

  toggle(index: number) {
    this.faqs[index].expanded = !this.faqs[index].expanded;
  }
}
