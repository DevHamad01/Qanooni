import { Component, ElementRef, ViewChild, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, ArrowLeft, Scale, Upload, FileText, X, Sparkles, Copy, CheckCheck, AlignLeft } from 'lucide-angular';
import { trigger, style, animate, transition } from '@angular/animations';
import { GroqService } from '../../core/services/groq.service';

const ANALYSIS_PROMPT = `You are Qanoon AI, a Pakistani legal document analyst. Analyze the extracted text from this legal document and provide:

1. **Document Type** — What kind of legal document is this?
2. **Summary** — A plain-language summary of what this document says (2-3 sentences)
3. **Key Terms & Clauses** — List the most important clauses, rights, and obligations
4. **Potential Red Flags** — Any concerning terms, unfair clauses, or things the person should be cautious about
5. **Your Rights** — What rights does this document give or take away from the reader under Pakistani law?
6. **Recommended Actions** — What should the person do next?

Be thorough but clear. Use simple language. Reference relevant Pakistani laws where applicable.`;

const SUMMARIZE_PROMPT = `You are Qanoon AI. The user has pasted or typed a legal document/text. Provide a clear, structured legal summary:

1. **What This Document Is** — One sentence document type identification
2. **Plain-Language Summary** — Explain what this says in simple everyday language (3-5 sentences). Avoid legal jargon.
3. **Key Points** — Bullet list of the 5 most important things to know
4. **Important Dates / Deadlines** — Any time-sensitive items (if applicable)
5. **Risks & Red Flags** — Anything concerning or unusual
6. **Your Next Steps** — What should the reader do now?

Write as if explaining to someone with no legal background. Reference Pakistani law where relevant.`;

const TABS = [
  { id: 'scan', label: 'Scan Document' },
  { id: 'summarize', label: 'Summarize Text' },
];

@Component({
  selector: 'app-scan',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, LucideAngularModule],
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(10px)' }),
        animate('500ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ]),
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('300ms ease-out', style({ opacity: 1 }))
      ])
    ])
  ],
  template: `
    <div class="min-h-screen bg-background pt-16">
      <div class="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div [@fadeUp] class="text-center mb-8">
          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight mb-3">Legal Document AI</h1>
          <p class="text-muted-foreground max-w-lg mx-auto">
            Upload a document for OCR analysis, or paste legal text for an instant plain-language summary.
          </p>
        </div>

        <!-- Tabs -->
        <div class="flex gap-1 p-1 rounded-xl bg-secondary/50 mb-8">
          @for (tab of tabs; track tab.id) {
            <button
              (click)="activeTab.set(tab.id)"
              class="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all"
              [class.bg-background]="activeTab() === tab.id"
              [class.shadow-sm]="activeTab() === tab.id"
              [class.text-foreground]="activeTab() === tab.id"
              [class.text-muted-foreground]="activeTab() !== tab.id"
              [class.hover:text-foreground]="activeTab() !== tab.id"
            >
              @if (tab.id === 'scan') {
                <lucide-icon [img]="UploadIcon" class="w-4 h-4"></lucide-icon>
              } @else {
                <lucide-icon [img]="AlignLeftIcon" class="w-4 h-4"></lucide-icon>
              }
              {{ tab.label }}
            </button>
          }
        </div>

        <!-- SCAN TAB -->
        @if (activeTab() === 'scan') {
          <div>
            @if (!file()) {
              <div
                [@fadeUp]
                (dragover)="handleDragOver($event)"
                (dragleave)="dragOver.set(false)"
                (drop)="handleDrop($event)"
                (click)="fileInput.click()"
                class="border-2 border-dashed rounded-3xl p-16 text-center cursor-pointer transition-all duration-300"
                [class.border-foreground/40]="dragOver()"
                [class.bg-secondary/50]="dragOver()"
                [class.border-border]="!dragOver()"
                [class.hover:border-foreground/20]="!dragOver()"
                [class.hover:bg-secondary/20]="!dragOver()"
              >
                <input #fileInput type="file" class="hidden" accept=".pdf,.txt,.png,.jpg,.jpeg,.webp,.xlsx,.csv" (change)="handleFileChange($event)" />
                <lucide-icon [img]="UploadIcon" class="w-10 h-10 text-muted-foreground/40 mx-auto mb-4"></lucide-icon>
                <p class="text-sm font-medium mb-1">Drop your document here or click to browse</p>
                <p class="text-xs text-muted-foreground">PDF, TXT, PNG, JPG, Excel, CSV — up to 10MB</p>
              </div>
            }

            @if (file() && !analysis()) {
              <div [@fadeUp] class="space-y-4">
                <!-- File header bar -->
                <div class="flex items-center gap-3 p-4 rounded-2xl border border-border/50 bg-card/60">
                  <div class="w-9 h-9 rounded-xl bg-secondary flex items-center justify-center shrink-0">
                    <lucide-icon [img]="FileTextIcon" class="w-4 h-4 text-muted-foreground"></lucide-icon>
                  </div>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-medium truncate">{{ file()!.name }}</p>
                    <p class="text-xs text-muted-foreground">{{ (file()!.size / 1024).toFixed(1) }} KB</p>
                  </div>
                  <button (click)="resetScan()" class="p-2 rounded-lg hover:bg-secondary transition-colors shrink-0">
                    <lucide-icon [img]="XIcon" class="w-4 h-4 text-muted-foreground"></lucide-icon>
                  </button>
                </div>

                <!-- Preview panels -->
                @if (preview()) {
                  <div class="rounded-2xl border border-border/50 bg-card/40 overflow-hidden">
                    <div class="px-4 py-2.5 border-b border-border/40 flex items-center gap-2">
                      <div class="w-2 h-2 rounded-full bg-green-500/70"></div>
                      <span class="text-xs text-muted-foreground">Image Preview</span>
                    </div>
                    <div class="p-4 flex justify-center bg-secondary/20">
                      <img [src]="preview()" alt="Document preview" class="max-h-80 rounded-xl object-contain border border-border/30 shadow-sm" />
                    </div>
                  </div>
                }

                @if (pdfObjectUrl()) {
                  <div class="rounded-2xl border border-border/50 bg-card/40 overflow-hidden">
                    <div class="px-4 py-2.5 border-b border-border/40 flex items-center gap-2">
                      <div class="w-2 h-2 rounded-full bg-red-500/70"></div>
                      <span class="text-xs text-muted-foreground">PDF Preview</span>
                    </div>
                    <iframe [src]="pdfObjectUrl()" title="PDF Preview" class="w-full h-80 bg-white"></iframe>
                  </div>
                }

                @if (textPreview()) {
                  <div class="rounded-2xl border border-border/50 bg-card/40 overflow-hidden">
                    <div class="px-4 py-2.5 border-b border-border/40 flex items-center gap-2">
                      <div class="w-2 h-2 rounded-full bg-blue-500/70"></div>
                      <span class="text-xs text-muted-foreground">Text Preview</span>
                      <span class="text-xs text-muted-foreground/60 ml-auto">First 2000 characters</span>
                    </div>
                    <pre class="p-4 text-xs text-foreground/80 leading-relaxed font-mono whitespace-pre-wrap break-words max-h-64 overflow-y-auto">{{ textPreview() }}</pre>
                  </div>
                }

                @if (!preview() && !pdfObjectUrl() && !textPreview()) {
                  <div class="rounded-2xl border border-border/50 bg-secondary/20 p-8 flex flex-col items-center gap-2 text-center">
                    <lucide-icon [img]="FileTextIcon" class="w-10 h-10 text-muted-foreground/30"></lucide-icon>
                    <p class="text-sm text-muted-foreground">No visual preview available for this file type.</p>
                    <p class="text-xs text-muted-foreground/60">The AI will extract and analyze the content.</p>
                  </div>
                }

                <button
                  (click)="handleAnalyze()"
                  [disabled]="isProcessing()"
                  class="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-foreground text-background text-sm font-medium hover:opacity-90 disabled:opacity-40 transition-opacity"
                >
                  @if (isProcessing()) {
                    <div class="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin"></div>
                    Analyzing document...
                  } @else {
                    <lucide-icon [img]="SparklesIcon" class="w-4 h-4"></lucide-icon>
                    Analyze Document
                  }
                </button>
                @if (isProcessing()) {
                  <p class="text-center text-xs text-muted-foreground">This may take 15–30 seconds. Using advanced AI analysis.</p>
                }
              </div>
            }

            @if (analysis()) {
              <div [@fadeUp] class="space-y-4">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <lucide-icon [img]="FileTextIcon" class="w-4 h-4 text-muted-foreground"></lucide-icon>
                    <span class="text-sm font-medium truncate max-w-xs">{{ file()?.name }}</span>
                  </div>
                  <div class="flex gap-2">
                    <button (click)="handleCopy(analysis()!, copied)" class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                      @if (copied()) {
                        <lucide-icon [img]="CheckCheckIcon" class="w-3.5 h-3.5"></lucide-icon>
                        Copied
                      } @else {
                        <lucide-icon [img]="CopyIcon" class="w-3.5 h-3.5"></lucide-icon>
                        Copy
                      }
                    </button>
                    <button (click)="resetScan()" class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                      <lucide-icon [img]="UploadIcon" class="w-3.5 h-3.5"></lucide-icon>
                      New Scan
                    </button>
                  </div>
                </div>
                <div class="rounded-2xl border border-border/50 bg-card/60 p-6">
                  <div class="text-sm leading-relaxed prose prose-sm prose-neutral max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0" [innerHTML]="renderMarkdown(analysis()!)"></div>
                </div>
                <div class="flex items-center gap-2 p-4 rounded-xl bg-secondary/40 border border-border/30">
                  <lucide-icon [img]="ScaleIcon" class="w-4 h-4 text-muted-foreground shrink-0"></lucide-icon>
                  <p class="text-xs text-muted-foreground">This analysis is for educational purposes only. For legal action, consult a qualified lawyer.</p>
                </div>
              </div>
            }
          </div>
        }

        <!-- SUMMARIZE TAB -->
        @if (activeTab() === 'summarize') {
          <div class="space-y-4">
            @if (!summary()) {
              <div [@fadeUp] class="space-y-4">
                <div class="relative">
                  <textarea
                    [(ngModel)]="pastedText"
                    placeholder="Paste your legal document text here... (legal notice, contract, FIR, court order, rental agreement, etc.)"
                    rows="10"
                    class="w-full p-4 rounded-2xl border border-border/50 bg-card/50 text-sm outline-none focus:border-foreground/20 transition-colors placeholder:text-muted-foreground/50 resize-none"
                    [disabled]="isSummarizing()"
                  ></textarea>
                  @if (pastedText()) {
                    <button (click)="pastedText.set('')" class="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-secondary text-muted-foreground transition-colors">
                      <lucide-icon [img]="XIcon" class="w-3.5 h-3.5"></lucide-icon>
                    </button>
                  }
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-xs text-muted-foreground">{{ pastedText().length }} characters</span>
                </div>
                <button
                  (click)="handleSummarize()"
                  [disabled]="!pastedText().trim() || isSummarizing()"
                  class="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-foreground text-background text-sm font-medium hover:opacity-90 disabled:opacity-40 transition-opacity"
                >
                  @if (isSummarizing()) {
                    <div class="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin"></div>
                    Summarizing...
                  } @else {
                    <lucide-icon [img]="AlignLeftIcon" class="w-4 h-4"></lucide-icon>
                    Summarize Document
                  }
                </button>
                @if (isSummarizing()) {
                  <p class="text-center text-xs text-muted-foreground">Generating plain-language summary using advanced AI...</p>
                }
              </div>
            }

            @if (summary()) {
              <div [@fadeUp] class="space-y-4">
                <div class="flex items-center justify-between">
                  <span class="text-sm font-medium">Legal Summary</span>
                  <div class="flex gap-2">
                    <button (click)="handleCopy(summary()!, summaryCopied)" class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                      @if (summaryCopied()) {
                        <lucide-icon [img]="CheckCheckIcon" class="w-3.5 h-3.5"></lucide-icon>
                        Copied
                      } @else {
                        <lucide-icon [img]="CopyIcon" class="w-3.5 h-3.5"></lucide-icon>
                        Copy
                      }
                    </button>
                    <button (click)="resetSummary()" class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                      <lucide-icon [img]="AlignLeftIcon" class="w-3.5 h-3.5"></lucide-icon>
                      New Summary
                    </button>
                  </div>
                </div>
                <div class="rounded-2xl border border-border/50 bg-card/60 p-6">
                  <div class="text-sm leading-relaxed prose prose-sm prose-neutral max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0" [innerHTML]="renderMarkdown(summary()!)"></div>
                </div>
                <div class="flex items-center gap-2 p-4 rounded-xl bg-secondary/40 border border-border/30">
                  <lucide-icon [img]="ScaleIcon" class="w-4 h-4 text-muted-foreground shrink-0"></lucide-icon>
                  <p class="text-xs text-muted-foreground">This summary is for educational purposes only. For legal action, consult a qualified lawyer.</p>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `
})
export class ScanComponent {
  private groqService = inject(GroqService);
  private sanitizer = inject(DomSanitizer);

  readonly tabs = TABS;
  activeTab = signal('scan');

  // Icons
  readonly ArrowLeftIcon = ArrowLeft;
  readonly ScaleIcon = Scale;
  readonly UploadIcon = Upload;
  readonly FileTextIcon = FileText;
  readonly XIcon = X;
  readonly SparklesIcon = Sparkles;
  readonly CopyIcon = Copy;
  readonly CheckCheckIcon = CheckCheck;
  readonly AlignLeftIcon = AlignLeft;

  // Scan state
  file = signal<File | null>(null);
  preview = signal<string | null>(null);
  pdfObjectUrl = signal<SafeResourceUrl | null>(null);
  textPreview = signal<string>('');
  isProcessing = signal(false);
  analysis = signal<string | null>(null);
  dragOver = signal(false);
  copied = signal(false);

  // Summarize state
  pastedText = signal('');
  isSummarizing = signal(false);
  summary = signal<string | null>(null);
  summaryCopied = signal(false);

  // Raw PDF object URL kept separately so we can revoke it later
  private rawPdfUrl: string | null = null;

  handleFile(f: File | null) {
    if (!f) return;
    this.file.set(f);
    this.analysis.set(null);
    this.preview.set(null);
    this.textPreview.set('');

    if (this.rawPdfUrl) {
      URL.revokeObjectURL(this.rawPdfUrl);
      this.rawPdfUrl = null;
      this.pdfObjectUrl.set(null);
    }

    if (f.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => this.preview.set(e.target?.result as string);
      reader.readAsDataURL(f);
    } else if (f.type === 'application/pdf') {
      this.rawPdfUrl = URL.createObjectURL(f);
      this.pdfObjectUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.rawPdfUrl));
    } else if (f.type === 'text/plain' || f.name.endsWith('.txt') || f.name.endsWith('.csv')) {
      const reader = new FileReader();
      reader.onload = (e) => this.textPreview.set((e.target?.result as string).slice(0, 2000));
      reader.readAsText(f);
    }
  }

  handleFileChange(e: Event) {
    const input = e.target as HTMLInputElement;
    if (input.files?.length) {
      this.handleFile(input.files[0]);
    }
    input.value = '';
  }

  handleDragOver(e: DragEvent) {
    e.preventDefault();
    this.dragOver.set(true);
  }

  handleDrop(e: DragEvent) {
    e.preventDefault();
    this.dragOver.set(false);
    if (e.dataTransfer?.files.length) {
      this.handleFile(e.dataTransfer.files[0]);
    }
  }

  resetScan() {
    this.file.set(null);
    this.preview.set(null);
    this.analysis.set(null);
    this.textPreview.set('');
    if (this.rawPdfUrl) {
      URL.revokeObjectURL(this.rawPdfUrl);
      this.rawPdfUrl = null;
      this.pdfObjectUrl.set(null);
    }
  }

  async handleAnalyze() {
    if (!this.file()) return;
    this.isProcessing.set(true);
    this.analysis.set(null);

    // Mock extraction and LLM call
    const docText = this.textPreview() || "Mock extracted text for demo";
    const prompt = `${ANALYSIS_PROMPT}\n\n--- DOCUMENT TEXT ---\n${docText}`;

    try {
      const result = await this.groqService.analyzeDocument(docText, ANALYSIS_PROMPT);
      this.analysis.set(result);
    } catch {
      this.analysis.set("An error occurred during analysis.");
    } finally {
      this.isProcessing.set(false);
    }
  }

  async handleSummarize() {
    if (!this.pastedText().trim()) return;
    this.isSummarizing.set(true);
    this.summary.set(null);

    const prompt = `${SUMMARIZE_PROMPT}\n\n--- TEXT TO SUMMARIZE ---\n${this.pastedText()}`;

    try {
      const result = await this.groqService.analyzeDocument(this.pastedText(), SUMMARIZE_PROMPT);
      this.summary.set(result);
    } catch {
      this.summary.set("An error occurred during summarization.");
    } finally {
      this.isSummarizing.set(false);
    }
  }

  resetSummary() {
    this.pastedText.set('');
    this.summary.set(null);
  }

  handleCopy(text: string, copySignal: any) {
    navigator.clipboard.writeText(text);
    copySignal.set(true);
    setTimeout(() => copySignal.set(false), 2000);
  }

  renderMarkdown(content: string): string {
    let html = content;
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold">$1</strong>');
    html = html.replace(/^### (.*$)/gm, '<h3 class="text-sm font-semibold my-1">$1</h3>');
    html = html.replace(/^## (.*$)/gm, '<h2 class="text-sm font-semibold my-2">$1</h2>');
    html = html.replace(/^# (.*$)/gm, '<h1 class="text-base font-semibold my-2">$1</h1>');
    html = html.replace(/^\d+\. (.*)$/gm, '<li class="my-0.5 ml-4 list-decimal">$1</li>');
    html = html.replace(/^[•\-\*] (.*)$/gm, '<li class="my-0.5 ml-4 list-disc">$1</li>');
    html = html.replace(/((?:<li[^>]*>.*<\/li>\n?)+)/g, '<ul class="my-1">$1</ul>');
    html = html.replace(/^(?!<)(.*\S.*)$/gm, '<p class="mb-2 last:mb-0">$1</p>');
    html = html.replace(/<p class="mb-2 last:mb-0"><(h[1-3]|ul|ol|li)/g, '<$1');
    return html;
  }
}
