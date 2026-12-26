import { Component, ElementRef, OnInit, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  BookOpen,
  Briefcase,
  ChevronRight,
  ExternalLink,
  FileText,
  Gavel,
  Home,
  LayoutGrid,
  LucideAngularModule,
  Search,
  Shield,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-angular';
import { ApiError, LawDetail, LawSummary, Source } from '../../core/models/api.models';
import { LawsService } from '../../core/services/laws.service';
import { MarkdownPipe } from '../../shared/pipes/markdown.pipe';

const CATEGORY_META: Record<string, { label: string; icon: any; color: string; bg: string }> = {
  All: { label: 'All laws', icon: LayoutGrid, color: 'text-foreground', bg: 'bg-foreground/5' },
  Constitutional: { label: 'Constitutional', icon: Shield, color: 'text-amber-600', bg: 'bg-amber-500/10' },
  Criminal: { label: 'Criminal', icon: Gavel, color: 'text-red-600', bg: 'bg-red-500/10' },
  Civil: { label: 'Civil & contracts', icon: FileText, color: 'text-blue-600', bg: 'bg-blue-500/10' },
  Family: { label: 'Family', icon: Users, color: 'text-purple-600', bg: 'bg-purple-500/10' },
  Property: { label: 'Property & rent', icon: Home, color: 'text-green-600', bg: 'bg-green-500/10' },
  Digital: { label: 'Cyber / digital', icon: Smartphone, color: 'text-sky-600', bg: 'bg-sky-500/10' },
  Labor: { label: 'Employment', icon: Briefcase, color: 'text-orange-600', bg: 'bg-orange-500/10' },
  Consumer: { label: 'Consumer rights', icon: ShoppingCart, color: 'text-teal-600', bg: 'bg-teal-500/10' },
};

@Component({
  selector: 'app-law-card',
  standalone: true,
  imports: [RouterLink, LucideAngularModule, MarkdownPipe],
  template: `
    @let law = data();
    <article [id]="'law-' + law.id" class="rounded-2xl border bg-card/50 overflow-hidden transition-all duration-200"
      [class]="highlight() ? 'border-foreground/40 shadow-md' : 'border-border/50 hover:border-border'">
      <button (click)="toggle()" class="w-full text-left p-5 flex items-start gap-4" [attr.aria-expanded]="expanded()">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5" [class]="meta().bg">
          <lucide-icon [img]="meta().icon" class="w-4 h-4" [class]="meta().color"></lucide-icon>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{{ meta().label }} · {{ law.jurisdiction.split('—')[0] }}</span>
              <h3 class="text-sm font-semibold mt-0.5 leading-snug">{{ law.title }}</h3>
            </div>
            <lucide-icon [img]="ChevronIcon" class="w-4 h-4 text-muted-foreground shrink-0 mt-1 transition-transform" [class.rotate-90]="expanded()"></lucide-icon>
          </div>
          <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed" [class.line-clamp-2]="!expanded()">{{ law.description }}</p>
        </div>
      </button>

      @if (expanded()) {
        <div class="px-5 pb-5 border-t border-border/40 pt-4 space-y-4">
          @if (law.highlight) {
            <div class="inline-block px-3 py-1 rounded-full bg-foreground/5 text-xs text-muted-foreground">{{ law.highlight }}</div>
          }
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Key provisions</p>
            <ul class="space-y-1.5">
              @for (r of law.key_provisions; track r) {
                <li class="flex items-start gap-2 text-xs text-foreground/80"><span class="w-1 h-1 rounded-full bg-foreground/40 mt-1.5 shrink-0"></span>{{ r }}</li>
              }
            </ul>
          </div>

          @if (detail()) {
            <div class="space-y-2">
              <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Plain-language summary by section</p>
              @for (s of detail()!.sections; track s.heading) {
                <details class="rounded-xl border border-border/50 bg-background/60">
                  <summary class="px-3.5 py-2.5 text-xs font-medium cursor-pointer select-none">{{ s.heading }}</summary>
                  <div class="md text-xs px-3.5 pb-3 text-foreground/85" [innerHTML]="s.content | markdown: false"></div>
                </details>
              }
            </div>
          } @else if (detailError()) {
            <p class="text-xs text-destructive">{{ detailError() }}</p>
          }

          <div class="flex flex-wrap items-center gap-2 pt-1">
            <span class="text-xs text-muted-foreground mr-auto">{{ law.size }}</span>
            @if (!detail()) {
              <button (click)="loadDetail()" [disabled]="loading()" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/60 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all disabled:opacity-50">
                <lucide-icon [img]="BookIcon" class="w-3 h-3"></lucide-icon>{{ loading() ? 'Loading…' : 'Read full summary' }}
              </button>
            }
            @if (law.source) {
              <a [href]="law.source" target="_blank" rel="noopener" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                Official text <lucide-icon [img]="ExternalIcon" class="w-3 h-3"></lucide-icon>
              </a>
            }
            <a routerLink="/chat" [queryParams]="{ q: 'Explain the ' + law.title + ' in simple language. What rights does it give me?' }"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity">
              <lucide-icon [img]="SparklesIcon" class="w-3 h-3"></lucide-icon>Ask AI about this law
            </a>
          </div>
        </div>
      }
    </article>
  `,
})
export class LawCardComponent {
  readonly data = input.required<LawSummary>();
  readonly startOpen = input(false);
  readonly highlight = input(false);
  private laws = inject(LawsService);

  readonly expanded = signal(false);
  readonly detail = signal<LawDetail | null>(null);
  readonly loading = signal(false);
  readonly detailError = signal('');
  readonly meta = computed(() => CATEGORY_META[this.data().category] ?? CATEGORY_META['All']);

  readonly ChevronIcon = ChevronRight;
  readonly BookIcon = BookOpen;
  readonly SparklesIcon = Sparkles;
  readonly ExternalIcon = ExternalLink;

  constructor() {
    effect(() => {
      if (this.startOpen()) {
        this.expanded.set(true);
        void this.loadDetail();
      }
    });
  }

  toggle() {
    this.expanded.update((v) => !v);
  }

  async loadDetail() {
    if (this.detail() || this.loading()) return;
    this.loading.set(true);
    this.detailError.set('');
    try {
      this.detail.set(await this.laws.getLaw(this.data().id));
    } catch (e) {
      this.detailError.set((e as ApiError).message);
    } finally {
      this.loading.set(false);
    }
  }
}

@Component({
  selector: 'app-library',
  standalone: true,
  imports: [FormsModule, RouterLink, LucideAngularModule, LawCardComponent],
  template: `
    <div class="min-h-screen bg-background pt-16">
      <div class="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div class="text-center mb-8">
          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight mb-3">Pakistani Law Library</h1>
          <p class="text-muted-foreground max-w-lg mx-auto">
            Plain-language summaries of key Pakistani laws — the same verified sources Qanoon AI cites in its answers.
          </p>
        </div>

        <div class="relative mb-5">
          <span class="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted-foreground" aria-hidden="true"><lucide-icon [img]="SearchIcon" class="w-4 h-4"></lucide-icon></span>
          <input type="search" placeholder="Search laws or describe a situation, e.g. “landlord kept my deposit”"
            [ngModel]="search()" (ngModelChange)="onSearch($event)" aria-label="Search laws"
            class="w-full pl-11 pr-4 py-3 rounded-xl border border-border/50 bg-card/50 text-sm outline-none focus:border-foreground/25 transition-colors placeholder:text-muted-foreground/60" />
        </div>

        <div class="flex gap-2 flex-wrap mb-8">
          @for (c of categoryIds(); track c) {
            <button (click)="category.set(c)"
              class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all"
              [class]="category() === c ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground hover:text-foreground'">
              <lucide-icon [img]="meta(c).icon" class="w-3 h-3"></lucide-icon>{{ meta(c).label }}
            </button>
          }
        </div>

        @if (loadError()) {
          <div class="text-center py-12">
            <p class="text-sm text-muted-foreground mb-3">{{ loadError() }}</p>
            <button (click)="load()" class="px-4 py-2 rounded-lg border border-border text-sm hover:bg-secondary">Retry</button>
          </div>
        } @else if (loading()) {
          <div class="space-y-2.5">@for (i of [1, 2, 3, 4, 5]; track i) {<div class="h-24 rounded-2xl bg-secondary/50 animate-pulse"></div>}</div>
        } @else {
          <!-- semantic section matches -->
          @if (search().trim().length >= 3) {
            <section class="mb-8" aria-live="polite">
              <h2 class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                <lucide-icon [img]="SparklesIcon" class="w-3.5 h-3.5"></lucide-icon>Most relevant sections
                @if (searching()) {<span class="w-3 h-3 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin"></span>}
              </h2>
              @if (sectionHits().length) {
                <div class="space-y-2">
                  @for (h of sectionHits(); track h.id) {
                    <button (click)="openLaw(h.law_id!)" class="w-full text-left p-3.5 rounded-xl border border-border/50 bg-card/40 hover:border-border hover:bg-card transition-all">
                      <p class="text-xs font-medium">{{ h.short_title }} — {{ h.section }}</p>
                      <p class="text-xs text-muted-foreground mt-1 line-clamp-2">{{ h.snippet }}</p>
                    </button>
                  }
                </div>
              } @else if (!searching()) {
                <p class="text-xs text-muted-foreground">No matching sections.</p>
              }
            </section>
          }

          <p class="text-xs text-muted-foreground mb-3">{{ filtered().length }} {{ filtered().length === 1 ? 'law' : 'laws' }}{{ category() !== 'All' ? ' in ' + meta(category()).label : '' }}</p>
          <div class="space-y-2.5">
            @for (law of filtered(); track law.id) {
              <app-law-card [data]="law" [startOpen]="law.id === focusId()" [highlight]="law.id === focusId()"></app-law-card>
            } @empty {
              <div class="text-center py-12 text-sm text-muted-foreground">
                No laws match “{{ search() }}”.
                <a routerLink="/chat" [queryParams]="{ q: search() }" class="block mt-2 text-foreground underline underline-offset-2">Ask Qanoon AI instead →</a>
              </div>
            }
          </div>
        }

        <div class="mt-10 p-4 rounded-xl bg-secondary/40 border border-border/30 text-center">
          <p class="text-xs text-muted-foreground">Educational summaries — laws are amended over time. For the authoritative text see pakistancode.gov.pk or the provincial code, and consult a lawyer for your case.</p>
        </div>
      </div>
    </div>
  `,
})
export class LibraryComponent implements OnInit {
  private lawsApi = inject(LawsService);
  private route = inject(ActivatedRoute);
  private host = inject(ElementRef<HTMLElement>);

  readonly laws = signal<LawSummary[]>([]);
  readonly categories = signal<string[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly search = signal('');
  readonly category = signal('All');
  readonly focusId = signal<string | null>(null);
  readonly sectionHits = signal<Source[]>([]);
  readonly searching = signal(false);
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private searchSeq = 0;

  readonly SearchIcon = Search;
  readonly SparklesIcon = Sparkles;

  readonly categoryIds = computed(() => ['All', ...this.categories().filter((c) => this.laws().some((l) => l.category === c))]);
  readonly filtered = computed(() => {
    const s = this.search().toLowerCase().trim();
    const cat = this.category();
    const hitIds = new Set(this.sectionHits().map((h) => h.law_id));
    return this.laws().filter((law) => {
      if (cat !== 'All' && law.category !== cat) return false;
      if (!s) return true;
      const hay = [law.title, law.short_title, law.description, law.highlight, ...law.key_provisions].join(' ').toLowerCase();
      return s.split(/\s+/).every((t) => hay.includes(t)) || hitIds.has(law.id);
    });
  });

  meta(c: string) {
    return CATEGORY_META[c] ?? CATEGORY_META['All'];
  }

  async ngOnInit() {
    await this.load();
    const lawId = this.route.snapshot.queryParamMap.get('law');
    if (lawId) this.openLaw(lawId);
  }

  async load() {
    this.loading.set(true);
    this.loadError.set('');
    try {
      const res = await this.lawsApi.listLaws();
      this.laws.set(res.laws);
      this.categories.set(res.categories);
    } catch (e) {
      this.loadError.set((e as ApiError).message);
    } finally {
      this.loading.set(false);
    }
  }

  onSearch(value: string) {
    this.search.set(value);
    clearTimeout(this.searchTimer);
    if (value.trim().length < 3) {
      this.sectionHits.set([]);
      return;
    }
    this.searchTimer = setTimeout(() => void this.runSearch(value.trim()), 350);
  }

  private async runSearch(q: string) {
    const seq = ++this.searchSeq;
    this.searching.set(true);
    try {
      const res = await this.lawsApi.search(q, this.category() === 'All' ? null : this.category());
      if (seq === this.searchSeq) this.sectionHits.set(res.results);
    } catch {
      if (seq === this.searchSeq) this.sectionHits.set([]);
    } finally {
      if (seq === this.searchSeq) this.searching.set(false);
    }
  }

  openLaw(id: string) {
    this.category.set('All');
    this.search.set('');
    this.sectionHits.set([]);
    this.focusId.set(null);
    queueMicrotask(() => {
      this.focusId.set(id);
      setTimeout(() => this.host.nativeElement.querySelector(`#law-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    });
  }
}
