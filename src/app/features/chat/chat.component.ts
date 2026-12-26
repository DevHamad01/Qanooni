import { Component, ElementRef, OnDestroy, OnInit, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertTriangle, LucideAngularModule, PanelLeft, Sparkles, X } from 'lucide-angular';
import { ApiError, Attachment } from '../../core/models/api.models';
import { DocumentsService } from '../../core/services/documents.service';
import { LawsService } from '../../core/services/laws.service';
import { AIAvatarComponent } from './components/ai-avatar.component';
import { ChatInputComponent, ChatSubmit } from './components/chat-input.component';
import { ChatMessageComponent } from './components/chat-message.component';
import { ChatSidebarComponent } from './components/chat-sidebar.component';
import { ChatStore } from './state/chat.store';

const SUGGESTED = [
  'Police are refusing to register my FIR. What can I do?',
  'Mera landlord security deposit wapas nahi kar raha',
  "My employer hasn't paid my salary for 3 months",
  'Someone is blackmailing me with my pictures online',
  'How can a wife get khula in Pakistan?',
  'میرے بھائی بہن کو وراثت میں حصہ نہیں دے رہے',
];

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [LucideAngularModule, AIAvatarComponent, ChatMessageComponent, ChatInputComponent, ChatSidebarComponent],
  template: `
    <div class="h-dvh pt-16 flex bg-background">
      <!-- desktop sidebar -->
      <aside class="hidden lg:block w-72 shrink-0 border-r border-border/50 bg-card/30">
        <app-chat-sidebar (newChat)="newChat()" (select)="open($event)" (remove)="remove($event)"></app-chat-sidebar>
      </aside>

      <!-- mobile drawer -->
      @if (drawerOpen()) {
        <div class="lg:hidden fixed inset-0 z-40 pt-16">
          <div class="absolute inset-0 bg-foreground/20 backdrop-blur-sm" (click)="drawerOpen.set(false)"></div>
          <aside class="relative w-72 max-w-[85vw] h-full bg-background border-r border-border shadow-xl">
            <app-chat-sidebar (newChat)="newChat()" (select)="open($event)" (remove)="remove($event)"></app-chat-sidebar>
          </aside>
        </div>
      }

      <section class="flex-1 min-w-0 flex flex-col">
        <!-- top bar -->
        <div class="shrink-0 h-12 flex items-center gap-2 px-3 sm:px-4 border-b border-border/40">
          <button (click)="drawerOpen.set(true)" class="lg:hidden p-2 -ml-1 rounded-lg hover:bg-secondary" aria-label="Open chat history">
            <lucide-icon [img]="PanelIcon" class="w-4 h-4"></lucide-icon>
          </button>
          <h1 class="text-sm font-medium truncate">{{ store.activeSession()?.title || 'New conversation' }}</h1>
          @if (health() === 'ok') {
            <span class="ml-auto hidden sm:inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span class="w-1.5 h-1.5 rounded-full bg-green-500"></span> Grounded in {{ lawCount() }} Pakistani statutes
            </span>
          }
        </div>

        @if (healthMessage()) {
          <div class="shrink-0 mx-3 sm:mx-6 mt-3 flex items-start gap-2.5 p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs" role="status">
            <lucide-icon [img]="AlertIcon" class="w-4 h-4 text-amber-600 shrink-0 mt-0.5"></lucide-icon>
            <p class="flex-1 text-foreground/80">{{ healthMessage() }}</p>
            <button (click)="healthMessage.set('')" class="p-0.5 rounded hover:bg-secondary" aria-label="Dismiss"><lucide-icon [img]="XIcon" class="w-3 h-3"></lucide-icon></button>
          </div>
        }

        <!-- messages -->
        <div #scroller class="flex-1 overflow-y-auto" (scroll)="onScroll()">
          @if (store.loadingSession()) {
            <div class="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
              @for (i of [1, 2, 3]; track i) {
                <div class="h-16 rounded-2xl bg-secondary/50 animate-pulse" [class.ml-auto]="i % 2" [class.w-2/3]="i % 2"></div>
              }
            </div>
          } @else if (store.isEmpty()) {
            <div class="min-h-full flex flex-col items-center justify-center px-6 py-10">
              <div class="mb-6"><app-ai-avatar></app-ai-avatar></div>
              <div class="text-center mb-8">
                <h2 class="text-2xl sm:text-3xl font-bold tracking-tight mb-2">How can I help you?</h2>
                <p class="text-sm text-muted-foreground max-w-md mx-auto">
                  Describe your legal situation in Urdu, Roman Urdu or English. Answers cite the actual Pakistani law they rely on.
                </p>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl w-full">
                @for (q of suggested; track q) {
                  <button (click)="ask(q)"
                    class="group flex items-start gap-3 p-3.5 rounded-xl border border-border/50 bg-card/50 hover:border-border hover:shadow-md text-left transition-all duration-200">
                    <lucide-icon [img]="SparklesIcon" class="w-4 h-4 text-muted-foreground shrink-0 mt-0.5 group-hover:text-foreground transition-colors"></lucide-icon>
                    <span class="text-sm text-muted-foreground group-hover:text-foreground transition-colors" dir="auto">{{ q }}</span>
                  </button>
                }
              </div>
            </div>
          } @else {
            <div class="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
              @for (msg of store.messages(); track $index) {
                <app-chat-message [message]="msg" (retry)="store.retry()"></app-chat-message>
              }
            </div>
          }
        </div>

        <div class="shrink-0 px-3 sm:px-6 pb-4 pt-2 max-w-3xl mx-auto w-full">
          <app-chat-input [busy]="store.streaming()" [prefillAttachment]="prefill()" (send)="submit($event)" (stop)="store.stop()"></app-chat-input>
        </div>
      </section>
    </div>
  `,
})
export class ChatComponent implements OnInit, OnDestroy {
  readonly store = inject(ChatStore);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private laws = inject(LawsService);
  private docs = inject(DocumentsService);
  private scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  readonly suggested = SUGGESTED;
  readonly drawerOpen = signal(false);
  readonly prefill = signal<Attachment | null>(null);
  readonly health = signal<'unknown' | 'ok' | 'degraded'>('unknown');
  readonly healthMessage = signal('');
  readonly lawCount = signal(0);
  private stickToBottom = true;

  readonly SparklesIcon = Sparkles;
  readonly PanelIcon = PanelLeft;
  readonly AlertIcon = AlertTriangle;
  readonly XIcon = X;

  constructor() {
    // keep ?session= in the URL so refresh/back keeps the conversation
    effect(() => {
      const id = this.store.activeId();
      untracked(() => {
        if (this.route.snapshot.queryParamMap.get('session') !== id) {
          void this.router.navigate([], { queryParams: { session: id }, replaceUrl: true });
        }
      });
    });
    // follow streaming output when the user is at the bottom
    effect(() => {
      this.store.messages();
      if (this.stickToBottom) queueMicrotask(() => this.scrollToBottom());
    });
  }

  async ngOnInit() {
    void this.checkHealth();
    void this.store.loadSessions();
    const params = this.route.snapshot.queryParamMap;
    const q = params.get('q');
    const docId = params.get('doc');
    const session = params.get('session');
    if (docId) {
      try {
        const doc = await this.docs.get(docId);
        this.store.newChat();
        this.prefill.set({ id: doc.id, filename: doc.filename });
      } catch {
        this.healthMessage.set('That document could not be found. Please upload it again.');
      }
    } else if (q) {
      this.store.newChat();
      void this.ask(q);
    } else if (session) {
      await this.open(session);
    }
  }

  ngOnDestroy() {
    // keep the conversation in the store, but don't keep generating in the background
    if (this.store.streaming()) this.store.stop();
  }

  async checkHealth() {
    try {
      const h = await this.laws.health();
      this.lawCount.set(h.index.laws);
      if (!h.llm_configured) {
        this.health.set('degraded');
        this.healthMessage.set(
          'The AI model is not configured on the server yet (GROQ_API_KEY missing). You can still browse the Law Library and Find a Lawyer.',
        );
      } else {
        this.health.set('ok');
      }
    } catch (e) {
      this.health.set('degraded');
      this.healthMessage.set((e as ApiError).message);
    }
  }

  ask(text: string) {
    this.stickToBottom = true;
    return this.store.send(text);
  }

  submit(e: ChatSubmit) {
    this.prefill.set(null);
    this.stickToBottom = true;
    void this.store.send(e.text, e.attachments);
  }

  newChat() {
    this.store.newChat();
    this.prefill.set(null);
    this.drawerOpen.set(false);
  }

  async open(id: string) {
    this.drawerOpen.set(false);
    this.stickToBottom = true;
    try {
      await this.store.openSession(id);
    } catch (e) {
      this.healthMessage.set((e as ApiError).message || 'Could not open that conversation.');
    }
  }

  async remove(id: string) {
    const s = this.store.sessions().find((x) => x.id === id);
    if (!confirm(`Delete "${s?.title ?? 'this conversation'}"? This cannot be undone.`)) return;
    try {
      await this.store.deleteSession(id);
    } catch (e) {
      this.healthMessage.set((e as ApiError).message);
    }
  }

  onScroll() {
    const el = this.scroller()?.nativeElement;
    if (!el) return;
    this.stickToBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }

  private scrollToBottom() {
    const el = this.scroller()?.nativeElement;
    if (el) el.scrollTop = el.scrollHeight;
  }
}
