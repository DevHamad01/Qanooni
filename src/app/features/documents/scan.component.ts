import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { AlertTriangle, AlignLeft, FileText, LucideAngularModule, MessageCircle, Sparkles, Upload, X } from 'lucide-angular';
import { AnalysisResult, ApiError, ResponseLanguage, UploadedDocument } from '../../core/models/api.models';
import { ACCEPTED_FILE_TYPES, DocumentsService, MAX_UPLOAD_MB } from '../../core/services/documents.service';
import { AnalysisViewComponent } from './analysis-view.component';

type Tab = 'scan' | 'summarize';

@Component({
  selector: 'app-scan',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, AnalysisViewComponent],
  template: `
    <div class="min-h-screen bg-background pt-16">
      <div class="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div class="text-center mb-8">
          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight mb-3">Legal Document AI</h1>
          <p class="text-muted-foreground max-w-lg mx-auto">
            Upload a contract, notice, FIR or agreement — or paste its text — and get a plain-language breakdown of
            what it means, the risks, and the Pakistani law that applies.
          </p>
        </div>

        <div class="flex gap-1 p-1 rounded-xl bg-secondary/60 mb-6" role="tablist">
          @for (t of tabs; track t.id) {
            <button role="tab" [attr.aria-selected]="tab() === t.id" (click)="tab.set(t.id)"
              class="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all"
              [class]="tab() === t.id ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'">
              <lucide-icon [img]="t.id === 'scan' ? UploadIcon : AlignIcon" class="w-4 h-4"></lucide-icon>{{ t.label }}
            </button>
          }
        </div>

        <!-- language -->
        <div class="flex items-center justify-end gap-2 mb-4">
          <label for="lang" class="text-xs text-muted-foreground">Explain in</label>
          <select id="lang" [(ngModel)]="language" class="text-xs rounded-lg border border-border/60 bg-card px-2 py-1.5 outline-none focus:border-foreground/30">
            <option value="english">English</option>
            <option value="urdu">اردو (Urdu)</option>
            <option value="roman_urdu">Roman Urdu</option>
          </select>
        </div>

        @if (error()) {
          <div class="mb-4 flex items-start gap-2.5 p-3.5 rounded-xl border border-destructive/30 bg-destructive/5" role="alert">
            <lucide-icon [img]="AlertIcon" class="w-4 h-4 text-destructive shrink-0 mt-0.5"></lucide-icon>
            <p class="flex-1 text-sm">{{ error() }}</p>
            <button (click)="error.set('')" aria-label="Dismiss" class="p-0.5 rounded hover:bg-secondary"><lucide-icon [img]="XIcon" class="w-3.5 h-3.5"></lucide-icon></button>
          </div>
        }

        @if (tab() === 'scan') {
          @if (!doc() && !uploading()) {
            <div
              (dragover)="$event.preventDefault(); dragOver.set(true)"
              (dragleave)="dragOver.set(false)"
              (drop)="onDrop($event)"
              (click)="fileInput.click()"
              (keydown.enter)="fileInput.click()"
              tabindex="0"
              role="button"
              aria-label="Upload a document"
              class="border-2 border-dashed rounded-3xl p-14 text-center cursor-pointer transition-all duration-300 outline-none focus-visible:border-foreground/40"
              [class]="dragOver() ? 'border-foreground/40 bg-secondary/50' : 'border-border hover:border-foreground/20 hover:bg-secondary/20'"
            >
              <input #fileInput type="file" class="hidden" [accept]="accept" (change)="onFileInput($event)" />
              <lucide-icon [img]="UploadIcon" class="w-10 h-10 text-muted-foreground/40 mx-auto mb-4"></lucide-icon>
              <p class="text-sm font-medium mb-1">Drop your document here or click to browse</p>
              <p class="text-xs text-muted-foreground">PDF, Word, TXT, CSV, Excel, or a photo (JPG/PNG) — up to {{ maxMb }} MB</p>
            </div>
          }

          @if (uploading()) {
            <div class="rounded-2xl border border-border/50 bg-card/50 p-10 text-center">
              <div class="w-8 h-8 mx-auto mb-3 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin"></div>
              <p class="text-sm font-medium">Reading {{ fileName() }}…</p>
              <p class="text-xs text-muted-foreground mt-1">Extracting text{{ isImage() ? ' with OCR' : '' }} and indexing it securely.</p>
            </div>
          }

          @if (doc(); as d) {
            <div class="space-y-4">
              <div class="flex items-center gap-3 p-4 rounded-2xl border border-border/50 bg-card/60">
                <div class="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center shrink-0">
                  <lucide-icon [img]="FileIcon" class="w-4 h-4 text-muted-foreground"></lucide-icon>
                </div>
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-medium truncate">{{ d.filename }}</p>
                  <p class="text-xs text-muted-foreground">
                    {{ d.chars.toLocaleString() }} characters{{ d.pages ? ' · ' + d.pages + (d.pages === 1 ? ' page' : ' pages') : '' }}{{ d.truncated ? ' · truncated' : '' }}
                  </p>
                </div>
                <button (click)="discussInChat()" class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/60 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                  <lucide-icon [img]="ChatIcon" class="w-3.5 h-3.5"></lucide-icon>Discuss in chat
                </button>
                <button (click)="reset()" class="p-2 rounded-lg hover:bg-secondary transition-colors shrink-0" aria-label="Remove document">
                  <lucide-icon [img]="XIcon" class="w-4 h-4 text-muted-foreground"></lucide-icon>
                </button>
              </div>

              @if (!result()) {
                @if (imageUrl()) {
                  <div class="rounded-2xl border border-border/50 overflow-hidden bg-secondary/20 p-4 flex justify-center">
                    <img [src]="imageUrl()" alt="Uploaded document" class="max-h-72 rounded-xl object-contain border border-border/30" />
                  </div>
                } @else if (pdfUrl()) {
                  <iframe [src]="pdfUrl()" title="PDF preview" class="w-full h-72 rounded-2xl border border-border/50 bg-white"></iframe>
                }
                <details class="rounded-2xl border border-border/50 bg-card/40 overflow-hidden" [open]="!imageUrl() && !pdfUrl()">
                  <summary class="px-4 py-2.5 text-xs text-muted-foreground cursor-pointer select-none">Extracted text (preview)</summary>
                  <pre class="px-4 pb-4 text-xs text-foreground/80 leading-relaxed font-mono whitespace-pre-wrap break-words max-h-64 overflow-y-auto" dir="auto">{{ d.preview }}</pre>
                </details>

                <button (click)="analyze()" [disabled]="analyzing()"
                  class="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-foreground text-background text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity">
                  @if (analyzing()) {
                    <span class="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin"></span>Analysing document…
                  } @else {
                    <lucide-icon [img]="SparklesIcon" class="w-4 h-4"></lucide-icon>Analyse document
                  }
                </button>
                @if (analyzing()) {
                  <p class="text-center text-xs text-muted-foreground">Reading clauses, checking risks and matching Pakistani law — usually 10–30 seconds.</p>
                }
              } @else {
                <app-analysis-view [result]="result()!"></app-analysis-view>
                <button (click)="discussInChat()" class="sm:hidden w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-border/60 text-sm">
                  <lucide-icon [img]="ChatIcon" class="w-4 h-4"></lucide-icon>Ask follow-up questions in chat
                </button>
              }
            </div>
          }
        }

        @if (tab() === 'summarize') {
          @if (!textResult()) {
            <div class="space-y-3">
              <div class="relative">
                <textarea [(ngModel)]="pasted" rows="11" dir="auto" maxlength="120000"
                  placeholder="Paste legal text here — a legal notice, contract, FIR, court order, rental agreement…"
                  class="w-full p-4 rounded-2xl border border-border/50 bg-card/50 text-sm outline-none focus:border-foreground/25 transition-colors placeholder:text-muted-foreground/50 resize-y"
                  [disabled]="analyzing()"></textarea>
                @if (pasted) {
                  <button (click)="pasted = ''" class="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-secondary text-muted-foreground" aria-label="Clear text">
                    <lucide-icon [img]="XIcon" class="w-3.5 h-3.5"></lucide-icon>
                  </button>
                }
              </div>
              <p class="text-xs text-muted-foreground">{{ pasted.length.toLocaleString() }} characters{{ pasted.trim().length && pasted.trim().length < 20 ? ' — add a bit more text' : '' }}</p>
              <button (click)="analyzeText()" [disabled]="pasted.trim().length < 20 || analyzing()"
                class="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-foreground text-background text-sm font-medium hover:opacity-90 disabled:opacity-40 transition-opacity">
                @if (analyzing()) {
                  <span class="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin"></span>Analysing…
                } @else {
                  <lucide-icon [img]="AlignIcon" class="w-4 h-4"></lucide-icon>Explain this text
                }
              </button>
            </div>
          } @else {
            <div class="space-y-4">
              <button (click)="textResult.set(null)" class="text-xs text-muted-foreground hover:text-foreground">← Analyse another text</button>
              <app-analysis-view [result]="textResult()!"></app-analysis-view>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class ScanComponent implements OnDestroy {
  private docs = inject(DocumentsService);
  private sanitizer = inject(DomSanitizer);
  private router = inject(Router);

  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'scan', label: 'Upload document' },
    { id: 'summarize', label: 'Paste text' },
  ];
  readonly accept = ACCEPTED_FILE_TYPES;
  readonly maxMb = MAX_UPLOAD_MB;

  readonly tab = signal<Tab>('scan');
  language: ResponseLanguage = 'english';
  pasted = '';
  readonly dragOver = signal(false);
  readonly uploading = signal(false);
  readonly analyzing = signal(false);
  readonly fileName = signal('');
  readonly isImage = signal(false);
  readonly doc = signal<(UploadedDocument & { truncated?: boolean }) | null>(null);
  readonly result = signal<AnalysisResult | null>(null);
  readonly textResult = signal<AnalysisResult | null>(null);
  readonly error = signal('');
  readonly imageUrl = signal<string | null>(null);
  readonly pdfUrl = signal<SafeResourceUrl | null>(null);
  private objectUrl: string | null = null;

  readonly UploadIcon = Upload;
  readonly AlignIcon = AlignLeft;
  readonly FileIcon = FileText;
  readonly XIcon = X;
  readonly SparklesIcon = Sparkles;
  readonly AlertIcon = AlertTriangle;
  readonly ChatIcon = MessageCircle;

  onFileInput(e: Event) {
    const el = e.target as HTMLInputElement;
    const f = el.files?.[0];
    el.value = '';
    if (f) void this.handleFile(f);
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.dragOver.set(false);
    const f = e.dataTransfer?.files?.[0];
    if (f) void this.handleFile(f);
  }

  async handleFile(file: File) {
    this.error.set('');
    const problem = this.docs.validate(file);
    if (problem) return this.error.set(problem);
    this.reset();
    this.fileName.set(file.name);
    this.isImage.set(file.type.startsWith('image/'));
    this.uploading.set(true);
    try {
      const doc = await this.docs.upload(file);
      this.doc.set(doc);
      this.objectUrl = URL.createObjectURL(file);
      if (file.type.startsWith('image/')) this.imageUrl.set(this.objectUrl);
      else if (file.type === 'application/pdf') this.pdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.objectUrl));
    } catch (e) {
      this.error.set((e as ApiError).message);
    } finally {
      this.uploading.set(false);
    }
  }

  async analyze() {
    const d = this.doc();
    if (!d) return;
    this.analyzing.set(true);
    this.error.set('');
    try {
      const res = await this.docs.analyze(d.id, this.language);
      this.result.set(res);
    } catch (e) {
      this.error.set((e as ApiError).message);
    } finally {
      this.analyzing.set(false);
    }
  }

  async analyzeText() {
    this.analyzing.set(true);
    this.error.set('');
    try {
      this.textResult.set(await this.docs.analyzeText(this.pasted.trim(), this.language));
    } catch (e) {
      this.error.set((e as ApiError).message);
    } finally {
      this.analyzing.set(false);
    }
  }

  discussInChat() {
    const d = this.doc();
    if (d) void this.router.navigate(['/chat'], { queryParams: { doc: d.id } });
  }

  reset() {
    this.doc.set(null);
    this.result.set(null);
    this.imageUrl.set(null);
    this.pdfUrl.set(null);
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
  }

  ngOnDestroy() {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
  }
}
