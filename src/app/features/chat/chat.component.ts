import { Component, ElementRef, ViewChild, signal, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, Scale, ArrowLeft, Sparkles } from 'lucide-angular';
import { trigger, style, animate, transition } from '@angular/animations';
import { AIAvatarComponent } from './components/ai-avatar.component';
import { ChatMessageComponent } from './components/chat-message.component';
import { ChatInputComponent } from './components/chat-input.component';
import { GroqService } from '../../core/services/groq.service';

const SYSTEM_PROMPT = `You are Qanoon AI, an AI legal assistant specialized in Pakistani law. You help Pakistani citizens understand their legal rights, laws, and procedures.

Guidelines:
- Always respond in the same language the user writes in (Urdu, Roman Urdu, or English)
- Explain laws in simple, easy-to-understand language
- Reference specific Pakistani laws when relevant (PPC, CrPC, Constitution, etc.)
- Provide actionable steps the user can take
- Suggest what documents/evidence to collect
- Recommend when to consult a real lawyer
- Be empathetic, respectful, and calming
- Always clarify you provide educational guidance, not legal advice
- Cover areas: property, family law, cybercrime, FIR, tenant rights, harassment, consumer rights, contracts, legal notices
- Use markdown formatting for clear structure (bold headings, bullet points, numbered steps)`;

const suggestedQuestions = [
  "How do I file an FIR if police refuse?",
  "What are my rights as a tenant in Pakistan?",
  "My employer hasn't paid my salary for 3 months",
  "How can I file a cybercrime complaint?",
];

interface ChatMessage {
  role: 'user' | 'ai';
  content: string;
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule, AIAvatarComponent, ChatMessageComponent, ChatInputComponent],
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('300ms ease-out', style({ opacity: 1 }))
      ])
    ]),
    trigger('fadeUpScale', [
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.9)' }),
        animate('600ms ease-out', style({ opacity: 1, transform: 'scale(1)' }))
      ])
    ]),
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(10px)' }),
        animate('500ms {{delay}}ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ], { params: { delay: 0 } })
    ])
  ],
  template: `
    <div class="h-screen flex flex-col bg-background pt-16">
      <!-- Messages area -->
      <div class="flex-1 overflow-y-auto">
        @if (isEmpty()) {
          <div class="h-full flex flex-col items-center justify-center px-6">
            <!-- AI Avatar -->
            <div [@fadeUpScale] class="mb-8">
              <app-ai-avatar></app-ai-avatar>
            </div>

            <div [@fadeUp]="{ value: '', params: { delay: 200 } }" class="text-center mb-8">
              <h1 class="text-2xl sm:text-3xl font-bold tracking-tight mb-2">How can I help you?</h1>
              <p class="text-sm text-muted-foreground max-w-md">
                Describe your legal situation in Urdu, Roman Urdu, or English — I'll explain your rights and guide you.
              </p>
            </div>

            <!-- Suggested questions -->
            <div [@fadeUp]="{ value: '', params: { delay: 400 } }" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl w-full">
              @for (q of suggestedQuestions; track q) {
                <button
                  (click)="handleSend(q)"
                  class="group flex items-start gap-3 p-4 rounded-xl border border-border/50 bg-card/50 hover:border-border hover:shadow-md text-left transition-all duration-200"
                >
                  <lucide-icon [img]="SparklesIcon" class="w-4 h-4 text-muted-foreground shrink-0 mt-0.5 group-hover:text-foreground transition-colors"></lucide-icon>
                  <span class="text-sm text-muted-foreground group-hover:text-foreground transition-colors">{{ q }}</span>
                </button>
              }
            </div>
          </div>
        } @else {
          <div class="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
            @for (msg of messages(); track $index) {
              <app-chat-message [message]="msg"></app-chat-message>
            }

            @if (isLoading()) {
              <div [@fadeIn] class="flex gap-3">
                <div class="w-7 h-7 rounded-lg bg-foreground flex items-center justify-center shrink-0">
                  <lucide-icon [img]="ScaleIcon" class="w-3 h-3 text-background"></lucide-icon>
                </div>
                <div class="px-4 py-3 rounded-2xl bg-secondary/60 border border-border/50">
                  <div class="flex gap-1.5">
                    <div class="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-bounce" style="animation-delay: 0ms"></div>
                    <div class="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-bounce" style="animation-delay: 150ms"></div>
                    <div class="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-bounce" style="animation-delay: 300ms"></div>
                  </div>
                </div>
              </div>
            }
            <div #messagesEnd></div>
          </div>
        }
      </div>

      <!-- Input area -->
      <div class="shrink-0 px-4 sm:px-6 pb-4 pt-2 max-w-3xl mx-auto w-full">
        <app-chat-input [isLoading]="isLoading()" (onSend)="handleSend($event)"></app-chat-input>
      </div>
    </div>
  `
})
export class ChatComponent {
  @ViewChild('messagesEnd') messagesEndRef!: ElementRef;
  private groqService = inject(GroqService);

  messages = signal<ChatMessage[]>([]);
  isLoading = signal(false);
  isEmpty = signal(true);

  readonly ScaleIcon = Scale;
  readonly ArrowLeftIcon = ArrowLeft;
  readonly SparklesIcon = Sparkles;
  readonly suggestedQuestions = suggestedQuestions;

  constructor() {
    effect(() => {
      const msgs = this.messages();
      this.isEmpty.set(msgs.length === 0);
      // Scroll to bottom on new messages
      setTimeout(() => {
        if (this.messagesEndRef?.nativeElement) {
          this.messagesEndRef.nativeElement.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    });
  }

  async handleSend(content: string) {
    const userMessage: ChatMessage = { role: 'user', content };
    const updatedMessages = [...this.messages(), userMessage];
    this.messages.set(updatedMessages);
    this.isLoading.set(true);

    const conversationHistory = updatedMessages
      .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n\n');

    const prompt = `${SYSTEM_PROMPT}\n\nConversation so far:\n${conversationHistory}\n\nRespond to the user's latest message. Be helpful, specific, and reference Pakistani law where applicable.`;

    try {
      const response = await this.groqService.chatWithHistory(content, conversationHistory, SYSTEM_PROMPT);
      this.messages.update(msgs => [...msgs, { role: 'ai', content: response }]);
    } catch (error) {
      this.messages.update(msgs => [...msgs, { role: 'ai', content: 'I apologize, but I encountered an error. Please try again.' }]);
    }
    this.isLoading.set(false);
  }
}
