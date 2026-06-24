import { Component, ElementRef, EventEmitter, Input, Output, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Send, Mic, Paperclip, MicOff, Globe, X, FileText } from 'lucide-angular';

const LANGUAGES = [
  { code: 'ur-PK', label: 'اردو', name: 'Urdu' },
  { code: 'en-US', label: 'EN', name: 'English' },
  { code: 'en-US', label: 'Roman', name: 'Roman Urdu' },
];

@Component({
  selector: 'app-chat-input',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <div class="relative">
      <!-- Error toast -->
      @if (voiceError()) {
        <div class="absolute -top-12 left-0 right-0 text-center text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
          {{ voiceError() }}
        </div>
      }

      <!-- Listening indicator -->
      @if (isListening()) {
        <div class="absolute -top-12 left-0 right-0 flex items-center justify-center">
          <div class="flex items-center gap-2 px-3 py-1.5 rounded-full bg-foreground/5 border border-border/50">
            <div class="flex gap-0.5 items-end h-3">
              @for (bar of listeningBars; track $index) {
                <div
                  class="w-0.5 bg-red-500 rounded-full animate-bounce"
                  [style.animation-delay]="($index * 120) + 'ms'"
                  [style.height.px]="3"
                ></div>
              }
            </div>
            <span class="text-xs text-muted-foreground">Listening in {{ selectedLang.name }}...</span>
          </div>
        </div>
      }

      <!-- Attached file preview -->
      @if (attachedFile()) {
        <div class="flex items-center gap-2 mb-2 px-3 py-2 rounded-xl border border-border/50 bg-secondary/40">
          <lucide-icon [img]="FileTextIcon" class="w-3.5 h-3.5 text-muted-foreground shrink-0"></lucide-icon>
          <span class="text-xs text-foreground truncate flex-1">{{ attachedFile()!.name }}</span>
          <span class="text-xs text-muted-foreground shrink-0">{{ formatFileSize(attachedFile()!.size) }} KB</span>
          <button (click)="attachedFile.set(null)" class="p-0.5 rounded hover:bg-secondary transition-colors shrink-0">
            <lucide-icon [img]="XIcon" class="w-3 h-3 text-muted-foreground"></lucide-icon>
          </button>
        </div>
      }

      <!-- Hidden file input -->
      <input
        #fileInput
        type="file"
        class="hidden"
        accept=".pdf,.txt,.png,.jpg,.jpeg,.webp,.xlsx,.csv"
        (change)="handleFileChange($event)"
      />

      <form (submit)="handleSubmit($event)">
        <div class="flex items-center gap-1.5 p-2 rounded-2xl border border-border/50 bg-card/80 backdrop-blur-xl shadow-lg">
          <!-- Attach file -->
          <button
            type="button"
            (click)="fileInput.click()"
            class="p-2.5 rounded-xl transition-all"
            [ngClass]="attachedFile() ? 'text-foreground bg-secondary' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'"
            title="Attach document (PDF, Word, Image...)"
            [disabled]="isLoading || isUploadingFile()"
          >
            <lucide-icon [img]="PaperclipIcon" class="w-4 h-4"></lucide-icon>
          </button>

          <input
            type="text"
            [(ngModel)]="message"
            name="message"
            [placeholder]="getPlaceholder()"
            class="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60 px-2 min-w-0"
            [disabled]="isLoading || isUploadingFile()"
          />

          <!-- Language picker -->
          <div class="relative shrink-0">
            <button
              type="button"
              (click)="showLangPicker.set(!showLangPicker())"
              class="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-all flex items-center gap-1"
              title="Switch voice language"
              [disabled]="isLoading || isUploadingFile()"
            >
              <lucide-icon [img]="GlobeIcon" class="w-3.5 h-3.5"></lucide-icon>
              <span class="text-[10px] font-medium hidden sm:inline">{{ selectedLang.label }}</span>
            </button>

            @if (showLangPicker()) {
              <div class="absolute bottom-full mb-2 right-0 bg-card border border-border rounded-xl shadow-lg overflow-hidden z-20 min-w-[140px]">
                @for (lang of languages; track $index; let i = $index) {
                  <button
                    type="button"
                    (click)="selectLang(i)"
                    class="w-full flex items-center gap-2 px-3 py-2.5 text-xs hover:bg-secondary transition-colors"
                    [class.bg-secondary]="i === langIndex"
                    [class.font-medium]="i === langIndex"
                  >
                    <span class="font-medium w-8">{{ lang.label }}</span>
                    <span class="text-muted-foreground">{{ lang.name }}</span>
                  </button>
                }
              </div>
            }
          </div>

          <!-- Mic button -->
          <button
            type="button"
            (click)="toggleVoice()"
            [disabled]="isLoading || isUploadingFile()"
            class="p-2.5 rounded-xl transition-all shrink-0"
            [ngClass]="isListening() ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'"
            [title]="isListening() ? 'Stop recording' : 'Voice input — ' + selectedLang.name"
          >
            @if (isListening()) {
              <lucide-icon [img]="MicOffIcon" class="w-4 h-4"></lucide-icon>
            } @else {
              <lucide-icon [img]="MicIcon" class="w-4 h-4"></lucide-icon>
            }
          </button>

          <!-- Send button -->
          <button
            type="submit"
            [disabled]="!canSend()"
            class="p-2.5 rounded-xl bg-foreground text-background disabled:opacity-30 hover:opacity-90 transition-opacity shrink-0"
          >
            @if (isUploadingFile()) {
              <div class="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin"></div>
            } @else {
              <lucide-icon [img]="SendIcon" class="w-4 h-4"></lucide-icon>
            }
          </button>
        </div>
      </form>

      <p class="text-center text-[10px] text-muted-foreground/50 mt-2">
        Qanoon AI provides educational guidance — not legal advice. Always consult a qualified lawyer.
      </p>
    </div>
  `
})
export class ChatInputComponent {
  @Input() isLoading = false;
  @Output() onSend = new EventEmitter<string>();
  @ViewChild('fileInput') fileInputRef!: ElementRef<HTMLInputElement>;

  message = '';
  langIndex = 0;
  showLangPicker = signal(false);
  isListening = signal(false);
  voiceError = signal('');
  attachedFile = signal<File | null>(null);
  isUploadingFile = signal(false);
  private recognitionRef: any = null;

  readonly SendIcon = Send;
  readonly MicIcon = Mic;
  readonly PaperclipIcon = Paperclip;
  readonly MicOffIcon = MicOff;
  readonly GlobeIcon = Globe;
  readonly XIcon = X;
  readonly FileTextIcon = FileText;

  languages = LANGUAGES;
  listeningBars = [0, 1, 2, 3];

  get selectedLang() {
    return this.languages[this.langIndex];
  }

  canSend() {
    return (this.message.trim() || this.attachedFile()) && !this.isLoading && !this.isUploadingFile();
  }

  getPlaceholder(): string {
    if (this.isListening()) return `Listening in ${this.selectedLang.name}...`;
    if (this.attachedFile()) return 'Ask about this document or send as-is...';
    return 'Describe your legal situation...';
  }

  formatFileSize(bytes: number): string {
    return (bytes / 1024).toFixed(0);
  }

  handleSubmit(e: Event) {
    e.preventDefault();
    if (!this.canSend()) return;

    if (this.attachedFile()) {
      const file = this.attachedFile()!;
      const combined = this.message.trim()
        ? `${this.message.trim()}\n\n[Attached document: ${file.name}]`
        : `Please analyze this document (${file.name}) and explain what it says, any important clauses, and my rights under Pakistani law.`;
      this.attachedFile.set(null);
      this.message = '';
      this.onSend.emit(combined);
    } else {
      this.onSend.emit(this.message.trim());
      this.message = '';
    }
  }

  handleFileChange(e: Event) {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    if (f) this.attachedFile.set(f);
    input.value = '';
  }

  toggleVoice() {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.voiceError.set('Voice input requires Chrome browser.');
      setTimeout(() => this.voiceError.set(''), 3000);
      return;
    }

    if (this.isListening()) {
      this.recognitionRef?.stop();
      this.isListening.set(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = this.selectedLang.code;
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => this.isListening.set(true);

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join('');
      this.message = transcript;
    };

    recognition.onerror = (e: any) => {
      this.isListening.set(false);
      if (e.error === 'not-allowed') {
        this.voiceError.set('Microphone permission denied. Please allow mic access.');
      } else if (e.error !== 'aborted') {
        this.voiceError.set('Voice error. Please try again.');
      }
      setTimeout(() => this.voiceError.set(''), 4000);
    };

    recognition.onend = () => this.isListening.set(false);

    this.recognitionRef = recognition;
    recognition.start();
  }

  selectLang(i: number) {
    this.langIndex = i;
    this.showLangPicker.set(false);
    if (this.isListening()) {
      this.recognitionRef?.stop();
      this.isListening.set(false);
    }
  }
}
