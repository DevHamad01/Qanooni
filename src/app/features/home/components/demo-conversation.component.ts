import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Scale, User } from 'lucide-angular';
import { InViewDirective } from '../../../shared/directives/in-view.directive';
import { trigger, style, animate, transition } from '@angular/animations';

@Component({
  selector: 'app-demo-conversation',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, LucideAngularModule, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('600ms {{delay}}ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ], { params: { delay: 0 } })
    ]),
    trigger('fadeUpContainer', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(30px)' }),
        animate('800ms 200ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ]),
    trigger('fadeUpMsg', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(15px)' }),
        animate('500ms {{delay}}ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ], { params: { delay: 0 } })
    ])
  ],
  template: `
    <section class="py-32 px-6 relative">
      <div class="absolute inset-0 bg-gradient-to-b from-transparent via-secondary/30 to-transparent"></div>
      <div class="max-w-4xl mx-auto relative z-10">
        <div appInView (inView)="isHeaderVisible = $event" [rootMargin]="'-100px'" class="text-center mb-16">
          @if (isHeaderVisible) {
            <div [@fadeUp]="{ value: true, params: { delay: 0 } }">
              <span class="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4 block">See It In Action</span>
              <h2 class="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4">
                Real Conversations.
                <br />Real Guidance.
              </h2>
            </div>
          }
        </div>

        <div appInView (inView)="isContainerVisible = $event" [rootMargin]="'-100px'">
          @if (isContainerVisible) {
            <div [@fadeUpContainer]="true" class="rounded-3xl border border-border/50 bg-card/80 backdrop-blur-xl overflow-hidden shadow-2xl shadow-foreground/[0.03]">
              <!-- Top bar -->
              <div class="flex items-center gap-2 px-5 py-3.5 border-b border-border/50">
                <div class="flex gap-1.5">
                  <div class="w-2.5 h-2.5 rounded-full bg-foreground/10"></div>
                  <div class="w-2.5 h-2.5 rounded-full bg-foreground/10"></div>
                  <div class="w-2.5 h-2.5 rounded-full bg-foreground/10"></div>
                </div>
                <span class="text-xs text-muted-foreground ml-2">Qanoon AI Chat</span>
              </div>

              <!-- Messages -->
              <div class="p-6 space-y-5">
                @for (msg of messages; track $index; let i = $index) {
                  <div [@fadeUpMsg]="{ value: true, params: { delay: 400 + i * 300 } }" class="flex gap-3" [class.justify-end]="msg.role === 'user'">
                    @if (msg.role === 'ai') {
                      <div class="w-8 h-8 rounded-xl bg-foreground flex items-center justify-center shrink-0 mt-1">
                        <lucide-icon [img]="ScaleIcon" class="w-3.5 h-3.5 text-background"></lucide-icon>
                      </div>
                    }
                    <div class="max-w-[80%] rounded-2xl px-5 py-3.5" [ngClass]="msg.role === 'user' ? 'bg-foreground text-background' : 'bg-secondary/50 border border-border/50'">
                      @if (msg.role === 'ai') {
                        <div class="text-sm leading-relaxed whitespace-pre-line prose prose-sm prose-neutral max-w-none [&_strong]:font-semibold">
                          @for (line of getLines(msg.content); track $index) {
                            <p class="mb-1 last:mb-0">{{ formatAiLine(line) }}</p>
                          }
                        </div>
                      } @else {
                        <p class="text-sm leading-relaxed">{{msg.content}}</p>
                      }
                    </div>
                    @if (msg.role === 'user') {
                      <div class="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center shrink-0 mt-1">
                        <lucide-icon [img]="UserIcon" class="w-3.5 h-3.5 text-foreground/60"></lucide-icon>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          }
        </div>
      </div>
    </section>
  `
})
export class DemoConversationComponent {
  readonly ScaleIcon = Scale;
  readonly UserIcon = User;
  
  isHeaderVisible = false;
  isContainerVisible = false;

  messages = [
    {
      role: 'user',
      content: "My landlord is not returning my security deposit (advance). I paid 2 lakh and he's refusing to give it back. What can I do?"
    },
    {
      role: 'ai',
      content: `Under Pakistani law, you have clear rights regarding your security deposit:

**Your Rights:**
• As per the Punjab Rented Premises Act 2009, a landlord must return the security deposit when you vacate the property.
• If deductions are made, the landlord must provide a written statement of damages.

**Steps You Should Take:**
1. Send a written notice (legal notice) to the landlord requesting the return within 15 days.
2. Keep all receipts, agreements, and communication records.
3. If he doesn't respond, you can file a complaint at the Rent Tribunal.

**Documents to Collect:**
• Rental agreement/contract
• Payment receipts of advance
• Any WhatsApp/SMS communication

Would you like me to help you draft a legal notice?`
    }
  ];

  getLines(content: string): string[] {
    return content.split('\n');
  }

  formatAiLine(line: string): string {
    return line.replace(/\*\*/g, '');
  }
}
