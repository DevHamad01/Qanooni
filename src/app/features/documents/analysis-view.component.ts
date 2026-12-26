import { TitleCasePipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileText,
  ListChecks,
  LucideAngularModule,
  Scale,
  ShieldAlert,
  Users,
} from 'lucide-angular';
import { AnalysisResult } from '../../core/models/api.models';
import { MarkdownPipe } from '../../shared/pipes/markdown.pipe';

@Component({
  selector: 'app-analysis-view',
  standalone: true,
  imports: [LucideAngularModule, MarkdownPipe, RouterLink, TitleCasePipe],
  template: `
    @let a = result().analysis;
    <div class="space-y-4">
      <!-- header -->
      <div class="rounded-2xl border border-border/50 bg-card/60 p-5">
        <div class="flex flex-wrap items-start gap-3">
          <div class="w-10 h-10 rounded-xl bg-foreground flex items-center justify-center shrink-0">
            <lucide-icon [img]="FileIcon" class="w-4 h-4 text-background"></lucide-icon>
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Document type</p>
            <h2 class="text-lg font-semibold leading-snug" dir="auto">{{ a.document_type }}</h2>
            @if (a.parties.length) {
              <p class="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground" dir="auto">
                <lucide-icon [img]="UsersIcon" class="w-3 h-3 shrink-0"></lucide-icon>{{ a.parties.join(' · ') }}
              </p>
            }
          </div>
          <span class="px-2.5 py-1 rounded-full text-xs font-medium border" [class]="riskClass(a.overall_risk)">
            {{ a.overall_risk | titlecase }} risk
          </span>
        </div>
        <div class="md text-sm mt-4" dir="auto" [innerHTML]="a.summary | markdown"></div>
        @if (result().condensed) {
          <p class="mt-3 text-[11px] text-muted-foreground">This long document was analysed in parts and then combined.</p>
        }
      </div>

      @if (a.key_points.length) {
        <section class="rounded-2xl border border-border/50 bg-card/40 p-5">
          <h3 class="flex items-center gap-2 text-sm font-semibold mb-3"><lucide-icon [img]="ListIcon" class="w-4 h-4"></lucide-icon>Key points</h3>
          <ul class="space-y-1.5">
            @for (p of a.key_points; track $index) {
              <li class="flex gap-2 text-sm text-foreground/85" dir="auto"><span class="mt-2 w-1 h-1 rounded-full bg-foreground/50 shrink-0"></span><span [innerHTML]="p | markdown"></span></li>
            }
          </ul>
        </section>
      }

      @if (a.red_flags.length) {
        <section class="rounded-2xl border border-border/50 bg-card/40 p-5">
          <h3 class="flex items-center gap-2 text-sm font-semibold mb-3"><lucide-icon [img]="ShieldIcon" class="w-4 h-4"></lucide-icon>Risks & red flags</h3>
          <div class="space-y-2.5">
            @for (f of sortedFlags(); track $index) {
              <div class="rounded-xl border p-3.5" [class]="flagClass(f.severity)">
                <div class="flex items-start gap-2">
                  <lucide-icon [img]="AlertIcon" class="w-4 h-4 shrink-0 mt-0.5"></lucide-icon>
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-medium text-foreground" dir="auto">{{ f.issue }}
                      <span class="ml-1 text-[10px] uppercase tracking-wider opacity-80">{{ f.severity }}</span></p>
                    <div class="md text-xs mt-1 text-foreground/75" dir="auto" [innerHTML]="f.explanation | markdown"></div>
                  </div>
                </div>
              </div>
            }
          </div>
        </section>
      }

      @if (a.key_clauses.length) {
        <section class="rounded-2xl border border-border/50 bg-card/40 p-5">
          <h3 class="flex items-center gap-2 text-sm font-semibold mb-2"><lucide-icon [img]="BookIcon" class="w-4 h-4"></lucide-icon>Important clauses</h3>
          <div class="divide-y divide-border/50">
            @for (c of a.key_clauses; track $index; let i = $index) {
              <div>
                <button (click)="toggle(i)" class="w-full flex items-center gap-2 py-2.5 text-left text-sm font-medium" [attr.aria-expanded]="open().has(i)">
                  <span class="flex-1" dir="auto">{{ c.title }}</span>
                  <lucide-icon [img]="ChevronIcon" class="w-4 h-4 text-muted-foreground transition-transform" [class.rotate-180]="open().has(i)"></lucide-icon>
                </button>
                @if (open().has(i)) {
                  <div class="md text-sm text-foreground/80 pb-3" dir="auto" [innerHTML]="c.explanation | markdown"></div>
                }
              </div>
            }
          </div>
        </section>
      }

      @if (a.important_dates.length) {
        <section class="rounded-2xl border border-border/50 bg-card/40 p-5">
          <h3 class="flex items-center gap-2 text-sm font-semibold mb-3"><lucide-icon [img]="CalendarIcon" class="w-4 h-4"></lucide-icon>Dates & deadlines</h3>
          <ul class="space-y-2">
            @for (d of a.important_dates; track $index) {
              <li class="flex gap-3 text-sm" dir="auto"><span class="shrink-0 font-medium min-w-[7rem]">{{ d.date }}</span><span class="text-foreground/80">{{ d.description }}</span></li>
            }
          </ul>
        </section>
      }

      @if (a.your_rights.length || a.your_obligations.length) {
        <div class="grid sm:grid-cols-2 gap-4">
          @if (a.your_rights.length) {
            <section class="rounded-2xl border border-border/50 bg-card/40 p-5">
              <h3 class="text-sm font-semibold mb-3">Your rights</h3>
              <ul class="space-y-1.5">@for (r of a.your_rights; track $index) {<li class="flex gap-2 text-sm text-foreground/85" dir="auto"><lucide-icon [img]="CheckCircleIcon" class="w-3.5 h-3.5 mt-0.5 text-green-600 shrink-0"></lucide-icon><span [innerHTML]="r | markdown"></span></li>}</ul>
            </section>
          }
          @if (a.your_obligations.length) {
            <section class="rounded-2xl border border-border/50 bg-card/40 p-5">
              <h3 class="text-sm font-semibold mb-3">Your obligations</h3>
              <ul class="space-y-1.5">@for (r of a.your_obligations; track $index) {<li class="flex gap-2 text-sm text-foreground/85" dir="auto"><span class="mt-2 w-1 h-1 rounded-full bg-foreground/50 shrink-0"></span><span [innerHTML]="r | markdown"></span></li>}</ul>
            </section>
          }
        </div>
      }

      @if (a.recommended_actions.length) {
        <section class="rounded-2xl border border-border/50 bg-card/40 p-5">
          <h3 class="text-sm font-semibold mb-3">Recommended next steps</h3>
          <ol class="space-y-2">
            @for (s of a.recommended_actions; track $index; let i = $index) {
              <li class="flex gap-3 text-sm" dir="auto"><span class="w-5 h-5 rounded-md bg-foreground text-background text-[10px] font-semibold flex items-center justify-center shrink-0">{{ i + 1 }}</span><span class="text-foreground/85" [innerHTML]="s | markdown"></span></li>
            }
          </ol>
        </section>
      }

      @if (a.relevant_laws.length) {
        <section class="rounded-2xl border border-border/50 bg-card/40 p-5">
          <h3 class="flex items-center gap-2 text-sm font-semibold mb-3"><lucide-icon [img]="ScaleIcon" class="w-4 h-4"></lucide-icon>Relevant Pakistani law</h3>
          <div class="space-y-3">
            @for (l of a.relevant_laws; track $index) {
              <div><p class="text-sm font-medium" dir="auto">{{ l.law }}</p><div class="md text-xs text-foreground/75 mt-0.5" dir="auto" [innerHTML]="l.explanation | markdown"></div></div>
            }
          </div>
          @if (result().sources.length) {
            <div class="mt-4 pt-3 border-t border-border/50">
              <p class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Sources</p>
              <ol class="space-y-1">
                @for (s of result().sources; track s.id) {
                  <li class="text-xs text-muted-foreground"><span class="font-semibold text-foreground">[{{ s.index }}]</span>
                    <a [routerLink]="['/laws']" [queryParams]="{ law: s.law_id }" class="hover:underline">{{ s.title }}</a> — {{ s.section }}</li>
                }
              </ol>
            </div>
          }
        </section>
      }

      <div class="flex flex-wrap items-center gap-2">
        <button (click)="copy()" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border/60 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
          <lucide-icon [img]="copied() ? CheckIcon : CopyIcon" class="w-3.5 h-3.5"></lucide-icon>{{ copied() ? 'Copied' : 'Copy report' }}
        </button>
        <p class="text-[11px] text-muted-foreground ml-auto">General legal information, not legal advice. Consult a qualified lawyer before acting.</p>
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class AnalysisViewComponent {
  readonly result = input.required<AnalysisResult>();
  readonly open = signal<Set<number>>(new Set([0]));
  readonly copied = signal(false);
  readonly sortedFlags = computed(() => {
    const order = { high: 0, medium: 1, low: 2 };
    return [...this.result().analysis.red_flags].sort((x, y) => order[x.severity] - order[y.severity]);
  });

  readonly FileIcon = FileText;
  readonly UsersIcon = Users;
  readonly ListIcon = ListChecks;
  readonly ShieldIcon = ShieldAlert;
  readonly AlertIcon = AlertTriangle;
  readonly BookIcon = BookOpen;
  readonly ChevronIcon = ChevronDown;
  readonly CalendarIcon = CalendarDays;
  readonly CheckCircleIcon = CheckCircle2;
  readonly ScaleIcon = Scale;
  readonly CopyIcon = Copy;
  readonly CheckIcon = Check;

  riskClass(r: string) {
    return r === 'high'
      ? 'bg-red-500/10 text-red-600 border-red-500/30'
      : r === 'medium'
        ? 'bg-amber-500/10 text-amber-700 border-amber-500/30'
        : 'bg-green-500/10 text-green-700 border-green-500/30';
  }

  flagClass(s: string) {
    return s === 'high'
      ? 'border-red-500/30 bg-red-500/5 text-red-600'
      : s === 'medium'
        ? 'border-amber-500/30 bg-amber-500/5 text-amber-700'
        : 'border-border bg-secondary/30 text-muted-foreground';
  }

  toggle(i: number) {
    this.open.update((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  }

  toMarkdown(): string {
    const a = this.result().analysis;
    const list = (title: string, items: string[]) => (items.length ? `\n## ${title}\n${items.map((i) => `- ${i}`).join('\n')}\n` : '');
    return [
      `# ${a.document_type}`,
      a.parties.length ? `Parties: ${a.parties.join(', ')}` : '',
      `Overall risk: ${a.overall_risk}`,
      `\n## Summary\n${a.summary}`,
      list('Key points', a.key_points),
      list('Risks & red flags', a.red_flags.map((f) => `**${f.issue}** (${f.severity}) — ${f.explanation}`)),
      list('Important clauses', a.key_clauses.map((c) => `**${c.title}** — ${c.explanation}`)),
      list('Dates & deadlines', a.important_dates.map((d) => `${d.date}: ${d.description}`)),
      list('Your rights', a.your_rights),
      list('Your obligations', a.your_obligations),
      list('Recommended next steps', a.recommended_actions),
      list('Relevant law', a.relevant_laws.map((l) => `**${l.law}** — ${l.explanation}`)),
      list('Sources', this.result().sources.map((s) => `[${s.index}] ${s.title} — ${s.section}`)),
      '\n_General legal information, not legal advice._',
    ]
      .filter(Boolean)
      .join('\n');
  }

  async copy() {
    await navigator.clipboard.writeText(this.toMarkdown());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }
}
