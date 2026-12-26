import { Component, ElementRef, OnDestroy, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FileText, Globe, LucideAngularModule, Mic, MicOff, Paperclip, Send, Square, X } from 'lucide-angular';
import { ApiError, Attachment } from '../../../core/models/api.models';
import { ACCEPTED_FILE_TYPES, DocumentsService } from '../../../core/services/documents.service';

const LANGUAGES = [
  { code: 'ur-PK', label: 'اردو', name: 'Urdu' },
  { code: 'en-US', label: 'EN', name: 'English' },
  // en-IN transcribes Urdu/Hindi speech in Latin script, which is how Roman Urdu is written
  { code: 'en-IN', label: 'Roman', name: 'Roman Urdu' },
];

export interface ChatSubmit {
  text: string;
  attachments: Attachment[];
}

@Component({
  selector: 'app-chat-input',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  template: `
    <div class="relative">
      @if (notice()) {
        <div class="absolute -top-11 left-0 right-0 text-center text-xs text-destructive bg-background border border-destructive/30 rounded-lg px-3 py-2 shadow-sm" role="alert">
          {{ notice() }}
        </div>
      } @else if (isListening()) {
        <div class="absolute -top-11 left-0 right-0 flex items-center justify-center">
          <div class="flex items-center gap-2 px-3 py-1.5 rounded-full bg-background border border-border/50 shadow-sm">
            <span class="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            <span class="text-xs text-muted-foreground">Listening in {{ lang().name }}…</span>
          </div>
        </div>
      }

      @if (attachment() || uploading()) {
        <div class="flex items-center gap-2 mb-2 px-3 py-2 rounded-xl border border-border/50 bg-secondary/40">
          @if (uploading()) {
            <span class="w-3.5 h-3.5 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin shrink-0"></span>
            <span class="text-xs text-muted-foreground truncate flex-1">Uploading & reading {{ uploadingName() }}…</span>
          } @else {
            <lucide-icon [img]="FileTextIcon" class="w-3.5 h-3.5 text-muted-foreground shrink-0"></lucide-icon>
            <span class="text-xs text-foreground truncate flex-1">{{ attachment()!.filename }}</span>
            <span class="text-[10px] text-muted-foreground shrink-0">ready</span>
            <button type="button" (click)="attachment.set(null)" class="p-0.5 rounded hover:bg-secondary transition-colors shrink-0" aria-label="Remove attachment">
              <lucide-icon [img]="XIcon" class="w-3 h-3 text-muted-foreground"></lucide-icon>
            </button>
          }
        </div>
      }

      <input #fileInput type="file" class="hidden" [accept]="accept" (change)="onFile($event)" />

      <form (submit)="submit($event)">
        <div class="flex items-end gap-1 p-2 rounded-2xl border border-border/60 bg-card/90 backdrop-blur-xl shadow-lg focus-within:border-foreground/30 transition-colors">
          <button type="button" (click)="fileInput.click()" [disabled]="busy() || uploading()"
            class="p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-all disabled:opacity-40 shrink-0"
            title="Attach a document (PDF, Word, image…)" aria-label="Attach document">
            <lucide-icon [img]="PaperclipIcon" class="w-4 h-4"></lucide-icon>
          </button>

          <textarea
            #textarea
            [(ngModel)]="text"
            name="message"
            rows="1"
            dir="auto"
            [placeholder]="placeholder()"
            (keydown)="onKeydown($event)"
            (input)="autosize()"
            maxlength="4000"
            aria-label="Message"
            class="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60 px-2 py-2.5 min-w-0 resize-none max-h-40 leading-relaxed"
          ></textarea>

          <div class="relative shrink-0">
            <button type="button" (click)="showLangs.set(!showLangs())"
              class="p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-all flex items-center gap-1"
              title="Voice input language" aria-label="Voice input language">
              <lucide-icon [img]="GlobeIcon" class="w-3.5 h-3.5"></lucide-icon>
              <span class="text-[10px] font-medium hidden sm:inline">{{ lang().label }}</span>
            </button>
            @if (showLangs()) {
              <div class="absolute bottom-full mb-2 right-0 bg-card border border-border rounded-xl shadow-lg overflow-hidden z-20 min-w-[150px]">
                @for (l of languages; track l.name; let i = $index) {
                  <button type="button" (click)="selectLang(i)"
                    class="w-full flex items-center gap-2 px-3 py-2.5 text-xs hover:bg-secondary transition-colors"
                    [class.bg-secondary]="i === langIndex()">
                    <span class="font-medium w-10 text-left">{{ l.label }}</span>
                    <span class="text-muted-foreground">{{ l.name }}</span>
                  </button>
                }
              </div>
            }
          </div>

          <button type="button" (click)="toggleVoice()" [disabled]="busy()"
            class="p-2.5 rounded-xl transition-all shrink-0 disabled:opacity-40"
            [class]="isListening() ? 'bg-red-500/10 text-red-500' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'"
            [attr.aria-label]="isListening() ? 'Stop voice input' : 'Voice input'">
            <lucide-icon [img]="isListening() ? MicOffIcon : MicIcon" class="w-4 h-4"></lucide-icon>
          </button>

          @if (busy()) {
            <button type="button" (click)="stop.emit()" class="p-2.5 rounded-xl bg-foreground text-background hover:opacity-90 transition-opacity shrink-0" aria-label="Stop generating" title="Stop">
              <lucide-icon [img]="SquareIcon" class="w-4 h-4 fill-current"></lucide-icon>
            </button>
          } @else {
            <button type="submit" [disabled]="!canSend()" class="p-2.5 rounded-xl bg-foreground text-background disabled:opacity-30 hover:opacity-90 transition-opacity shrink-0" aria-label="Send">
              <lucide-icon [img]="SendIcon" class="w-4 h-4"></lucide-icon>
            </button>
          }
        </div>
      </form>

      <p class="text-center text-[10px] text-muted-foreground/60 mt-2">
        Qanoon AI gives general legal information with sources — not legal advice. Consult a qualified lawyer for your case.
      </p>
    </div>
  `,
})
export class ChatInputComponent implements OnDestroy {
  readonly busy = input(false);
  readonly prefillAttachment = input<Attachment | null>(null);
  readonly send = output<ChatSubmit>();
  readonly stop = output<void>();

  private docs = inject(DocumentsService);
  private textareaRef = viewChild<ElementRef<HTMLTextAreaElement>>('textarea');

  readonly accept = ACCEPTED_FILE_TYPES;
  readonly languages = LANGUAGES;
  text = '';
  readonly langIndex = signal(0);
  readonly showLangs = signal(false);
  readonly isListening = signal(false);
  readonly notice = signal('');
  readonly attachment = signal<Attachment | null>(null);
  readonly uploading = signal(false);
  readonly uploadingName = signal('');
  private recognition: any = null;
  private noticeTimer: ReturnType<typeof setTimeout> | undefined;

  readonly SendIcon = Send;
  readonly MicIcon = Mic;
  readonly MicOffIcon = MicOff;
  readonly PaperclipIcon = Paperclip;
  readonly GlobeIcon = Globe;
  readonly XIcon = X;
  readonly FileTextIcon = FileText;
  readonly SquareIcon = Square;

  constructor() {
    effect(() => {
      const pre = this.prefillAttachment();
      if (pre) this.attachment.set(pre);
    });
  }

  lang() {
    return this.languages[this.langIndex()];
  }

  canSend() {
    return (!!this.text.trim() || !!this.attachment()) && !this.busy() && !this.uploading();
  }

  placeholder() {
    if (this.isListening()) return `Listening in ${this.lang().name}…`;
    if (this.attachment()) return 'Ask about this document, or press send for a full explanation…';
    return 'Describe your legal situation… (English, اردو, or Roman Urdu)';
  }

  focus() {
    this.textareaRef()?.nativeElement.focus();
  }

  autosize() {
    const el = this.textareaRef()?.nativeElement;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  }

  onKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      this.submit(e);
    }
  }

  submit(e: Event) {
    e.preventDefault();
    if (!this.canSend()) return;
    const attachment = this.attachment();
    const text =
      this.text.trim() ||
      `Please explain this document (${attachment!.filename}): what it says, the important clauses, any risks, and my rights under Pakistani law.`;
    this.send.emit({ text, attachments: attachment ? [attachment] : [] });
    this.text = '';
    this.attachment.set(null);
    setTimeout(() => this.autosize());
  }

  async onFile(e: Event) {
    const inputEl = e.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;
    const problem = this.docs.validate(file);
    if (problem) return this.flash(problem);
    this.uploading.set(true);
    this.uploadingName.set(file.name);
    try {
      const doc = await this.docs.upload(file);
      this.attachment.set({ id: doc.id, filename: doc.filename });
      this.focus();
    } catch (err) {
      this.flash((err as ApiError).message);
    } finally {
      this.uploading.set(false);
    }
  }

  toggleVoice() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return this.flash('Voice input is supported in Chrome and Edge.');
    if (this.isListening()) {
      this.recognition?.stop();
      return;
    }
    const base = this.text;
    const rec = new SR();
    rec.lang = this.lang().code;
    rec.continuous = false;
    rec.interimResults = true;
    rec.onstart = () => this.isListening.set(true);
    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results).map((r: any) => r[0].transcript).join('');
      this.text = (base ? base + ' ' : '') + transcript;
      this.autosize();
    };
    rec.onerror = (ev: any) => {
      this.isListening.set(false);
      if (ev.error === 'not-allowed') this.flash('Microphone permission denied. Please allow mic access.');
      else if (ev.error !== 'aborted' && ev.error !== 'no-speech') this.flash('Voice input error. Please try again.');
    };
    rec.onend = () => this.isListening.set(false);
    this.recognition = rec;
    rec.start();
  }

  selectLang(i: number) {
    this.langIndex.set(i);
    this.showLangs.set(false);
    this.recognition?.stop();
  }

  private flash(msg: string) {
    this.notice.set(msg);
    clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => this.notice.set(''), 4500);
  }

  ngOnDestroy() {
    this.recognition?.abort?.();
    clearTimeout(this.noticeTimer);
  }
}
