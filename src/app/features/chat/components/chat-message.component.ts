import { Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  FileText,
  LucideAngularModule,
  RotateCcw,
  Scale,
  User,
  Users,
} from 'lucide-angular';
import { ChatMessage, Source } from '../../../core/models/api.models';
import { MarkdownPipe } from '../../../shared/pipes/markdown.pipe';

@Component({
  selector: 'app-chat-message',
  standalone: true,
  imports: [LucideAngularModule, MarkdownPipe, RouterLink],
  template: `
    @let m = message();
    <div class="flex gap-3" [class.justify-end]="m.role === 'user'">
      @if (m.role === 'assistant') {
        <div class="w-7 h-7 rounded-lg bg-foreground flex items-center justify-center shrink-0 mt-1" aria-hidden="true">
          <lucide-icon [img]="ScaleIcon" class="w-3.5 h-3.5 text-background"></lucide-icon>
        </div>
      }

      <div class="min-w-0" [class]="m.role === 'user' ? 'max-w-[85%] sm:max-w-[75%]' : 'flex-1 max-w-full'">
        @if (m.role === 'user') {
          @if (m.attachments?.length) {
            <div class="flex flex-wrap justify-end gap-1.5 mb-1.5">
              @for (a of m.attachments; track a.id) {
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary text-xs text-foreground/80">
                  <lucide-icon [img]="FileTextIcon" class="w-3 h-3"></lucide-icon>{{ a.filename }}
                </span>
              }
            </div>
          }
          <div class="rounded-2xl rounded-tr-md px-4 py-2.5 bg-foreground text-background">
            <p class="text-sm leading-relaxed whitespace-pre-wrap break-words" dir="auto">{{ m.content }}</p>
          </div>
        } @else {
          <!-- pipeline progress while the agent works -->
          @if (m.pending && !m.content) {
            <div class="rounded-2xl rounded-tl-md px-4 py-3 bg-secondary/60 border border-border/50 inline-block" role="status" aria-live="polite">
              <div class="flex items-center gap-2.5">
                <div class="flex gap-1">
                  <span class="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:0ms]"></span>
                  <span class="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:150ms]"></span>
                  <span class="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:300ms]"></span>
                </div>
                <span class="text-xs text-muted-foreground">{{ m.status || 'Thinking' }}…</span>
              </div>
              @if ((m.steps?.length ?? 0) > 1) {
                <ol class="mt-2 space-y-0.5">
                  @for (step of previousSteps(); track $index) {
                    <li class="flex items-center gap-1.5 text-[11px] text-muted-foreground/70">
                      <lucide-icon [img]="CheckIcon" class="w-3 h-3 text-green-600"></lucide-icon>{{ step }}
                    </li>
                  }
                </ol>
              }
            </div>
          }

          @if (m.content) {
            <div
              class="md text-sm leading-relaxed"
              dir="auto"
              [class.streaming]="m.pending"
              [innerHTML]="m.content | markdown"
              (click)="onContentClick($event)"
            ></div>
          }

          @if (m.error) {
            <div class="mt-2 flex items-start gap-2.5 p-3 rounded-xl border border-destructive/30 bg-destructive/5" role="alert">
              <lucide-icon [img]="AlertIcon" class="w-4 h-4 text-destructive shrink-0 mt-0.5"></lucide-icon>
              <div class="flex-1 text-xs">
                <p class="text-foreground">{{ m.error.message }}</p>
                @if (m.error.code !== 'llm_not_configured') {
                  <button (click)="retry.emit()" class="mt-1.5 inline-flex items-center gap-1 font-medium text-foreground hover:underline">
                    <lucide-icon [img]="RetryIcon" class="w-3 h-3"></lucide-icon> Try again
                  </button>
                }
              </div>
            </div>
          }

          @if (!m.pending && m.content && !m.error) {
            <!-- sources -->
            @if (m.sources?.length) {
              <div class="mt-3 rounded-xl border border-border/60 bg-card/50 overflow-hidden">
                <button
                  (click)="sourcesOpen.set(!sourcesOpen())"
                  class="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                  [attr.aria-expanded]="sourcesOpen()"
                >
                  <lucide-icon [img]="BookIcon" class="w-3.5 h-3.5"></lucide-icon>
                  Sources ({{ m.sources!.length }})
                  <span class="hidden sm:flex flex-wrap gap-1 ml-1 overflow-hidden max-h-5">
                    @for (t of sourceTitles(); track t) {
                      <span class="px-1.5 rounded bg-secondary text-[10px] font-normal">{{ t }}</span>
                    }
                  </span>
                  <lucide-icon [img]="ChevronIcon" class="w-3.5 h-3.5 ml-auto transition-transform" [class.rotate-180]="sourcesOpen()"></lucide-icon>
                </button>
                @if (sourcesOpen()) {
                  <ol class="border-t border-border/50 divide-y divide-border/40">
                    @for (s of m.sources!; track s.id) {
                      <li [id]="anchor(s)" class="px-3 py-2.5 transition-colors" [class.bg-secondary]="highlighted() === s.index">
                        <div class="flex items-start gap-2">
                          <span class="shrink-0 w-5 h-5 rounded-md bg-foreground text-background text-[10px] font-semibold flex items-center justify-center">{{ s.index }}</span>
                          <div class="min-w-0 flex-1">
                            <p class="text-xs font-medium leading-snug">
                              @if (s.kind === 'law' && s.law_id) {
                                <a [routerLink]="['/laws']" [queryParams]="{ law: s.law_id }" class="hover:underline">{{ s.title }}</a>
                              } @else {
                                {{ s.title }}
                              }
                            </p>
                            <p class="text-[11px] text-muted-foreground">{{ s.section }}</p>
                            <p class="mt-1 text-[11px] text-foreground/70 leading-relaxed line-clamp-3">{{ s.snippet }}</p>
                          </div>
                        </div>
                      </li>
                    }
                  </ol>
                }
              </div>
            }

            <!-- actions -->
            <div class="mt-2 flex flex-wrap items-center gap-1">
              <button (click)="copy()" class="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors" [attr.aria-label]="copied() ? 'Copied' : 'Copy answer'">
                <lucide-icon [img]="copied() ? CheckIcon : CopyIcon" class="w-3 h-3"></lucide-icon>{{ copied() ? 'Copied' : 'Copy' }}
              </button>
              @if (m.suggested_specialization) {
                <a [routerLink]="['/lawyers']" [queryParams]="{ spec: m.suggested_specialization }" class="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                  <lucide-icon [img]="UsersIcon" class="w-3 h-3"></lucide-icon>Find a {{ m.suggested_specialization }} lawyer
                </a>
              }
            </div>
          }
        }
      </div>

      @if (m.role === 'user') {
        <div class="w-7 h-7 rounded-lg bg-secondary flex items-center justify-center shrink-0 mt-1" aria-hidden="true">
          <lucide-icon [img]="UserIcon" class="w-3.5 h-3.5 text-foreground/60"></lucide-icon>
        </div>
      }
    </div>
  `,
})
export class ChatMessageComponent {
  readonly message = input.required<ChatMessage>();
  readonly retry = output<void>();

  private host = inject(ElementRef<HTMLElement>);
  readonly sourcesOpen = signal(false);
  readonly highlighted = signal<number | null>(null);
  readonly copied = signal(false);
  readonly previousSteps = computed(() => (this.message().steps ?? []).slice(0, -1));
  /** Distinct law/document names cited, for the collapsed sources header. */
  readonly sourceTitles = computed(() => {
    const titles = (this.message().sources ?? []).map((s) => s.short_title || s.title).filter(Boolean);
    return [...new Set(titles)].slice(0, 3);
  });

  readonly ScaleIcon = Scale;
  readonly UserIcon = User;
  readonly BookIcon = BookOpen;
  readonly ChevronIcon = ChevronDown;
  readonly CopyIcon = Copy;
  readonly CheckIcon = Check;
  readonly AlertIcon = AlertTriangle;
  readonly RetryIcon = RotateCcw;
  readonly UsersIcon = Users;
  readonly FileTextIcon = FileText;

  private readonly uid = Math.random().toString(36).slice(2, 8);

  anchor(s: Source) {
    return `src-${this.uid}-${s.index}`;
  }

  /** Clicking a [n] citation opens the sources list and highlights that source. */
  onContentClick(event: MouseEvent) {
    const el = (event.target as HTMLElement).closest('sup.cite') as HTMLElement | null;
    if (!el) return;
    const n = Number(el.dataset['cite']);
    const src = this.message().sources?.find((s) => s.index === n);
    if (!src) return;
    this.sourcesOpen.set(true);
    this.highlighted.set(n);
    setTimeout(() => {
      this.host.nativeElement.querySelector(`#${this.anchor(src)}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    setTimeout(() => this.highlighted.set(null), 2000);
  }

  async copy() {
    const m = this.message();
    const sources = (m.sources ?? []).map((s) => `[${s.index}] ${s.title} — ${s.section}`).join('\n');
    await navigator.clipboard.writeText(sources ? `${m.content}\n\nSources:\n${sources}` : m.content);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }
}
