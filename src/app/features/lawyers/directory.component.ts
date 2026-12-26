import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Info, LucideAngularModule, MapPin, MessageCircle, Search, Star } from 'lucide-angular';
import { ApiError, Lawyer } from '../../core/models/api.models';
import { LawsService } from '../../core/services/laws.service';

@Component({
  selector: 'app-lawyer-card',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    @let l = lawyer();
    <article class="p-5 rounded-2xl border border-border/50 bg-card/50 hover:border-border hover:shadow-md transition-all duration-200">
      <div class="flex items-start gap-4">
        <div class="w-12 h-12 rounded-2xl bg-foreground flex items-center justify-center shrink-0" aria-hidden="true">
          <span class="text-sm font-bold text-background">{{ l.initials }}</span>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h3 class="text-sm font-semibold">{{ l.name }}</h3>
              <div class="flex items-center gap-1.5 mt-0.5 text-xs text-muted-foreground">
                <lucide-icon [img]="MapPinIcon" class="w-3 h-3"></lucide-icon>{{ l.city }}
                <span class="text-muted-foreground/40">·</span>{{ l.experience_years }} years experience
              </div>
            </div>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0"
              [class]="l.available ? 'bg-green-500/10 text-green-700' : 'bg-muted text-muted-foreground'">
              {{ l.available ? 'Available' : 'Busy' }}
            </span>
          </div>
          <div class="flex flex-wrap gap-1.5 mt-2.5">
            @for (s of l.specializations; track s) {
              <span class="px-2 py-0.5 rounded-full bg-secondary text-xs text-foreground/70">{{ s }}</span>
            }
          </div>
          <p class="text-xs text-muted-foreground mt-2.5 leading-relaxed">{{ l.bio }}</p>
          <div class="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-border/40">
            <div class="flex items-center gap-3">
              <span class="flex items-center gap-1 text-xs"><lucide-icon [img]="StarIcon" class="w-3.5 h-3.5 fill-amber-400 text-amber-400"></lucide-icon><strong>{{ l.rating }}</strong><span class="text-muted-foreground">({{ l.reviews }})</span></span>
              <span class="text-xs text-muted-foreground">{{ l.fee }}</span>
            </div>
            <a routerLink="/chat" [queryParams]="{ q: 'I need help with a ' + l.specializations[0].toLowerCase() + ' law matter. What are my rights and what should I prepare before meeting a lawyer?' }"
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity">
              <lucide-icon [img]="ChatIcon" class="w-3 h-3"></lucide-icon>Prepare with AI first
            </a>
          </div>
          <p class="text-[10px] text-muted-foreground/70 mt-2">Speaks: {{ l.languages.join(', ') }}</p>
        </div>
      </div>
    </article>
  `,
})
export class LawyerCardComponent {
  readonly lawyer = input.required<Lawyer>();
  readonly MapPinIcon = MapPin;
  readonly StarIcon = Star;
  readonly ChatIcon = MessageCircle;
}

@Component({
  selector: 'app-directory',
  standalone: true,
  imports: [FormsModule, LucideAngularModule, LawyerCardComponent],
  template: `
    <div class="min-h-screen bg-background pt-16">
      <div class="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div class="text-center mb-8">
          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight mb-3">Find a Lawyer</h1>
          <p class="text-muted-foreground max-w-lg mx-auto">Understand your situation with Qanoon AI first, then consult a professional who handles your type of case.</p>
        </div>

        <div class="mb-6 flex items-start gap-2.5 p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs text-foreground/80">
          <lucide-icon [img]="InfoIcon" class="w-4 h-4 text-amber-600 shrink-0 mt-0.5"></lucide-icon>
          <p><strong>Sample listings.</strong> These profiles are demonstration data, not real advocates. Always verify a lawyer's licence with the Pakistan Bar Council or your provincial Bar Council before hiring.</p>
        </div>

        <div class="relative mb-4">
          <span class="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted-foreground" aria-hidden="true"><lucide-icon [img]="SearchIcon" class="w-4 h-4"></lucide-icon></span>
          <input type="search" placeholder="Search by name, city or speciality…" [ngModel]="q()" (ngModelChange)="onQuery($event)" aria-label="Search lawyers"
            class="w-full pl-11 pr-4 py-3 rounded-xl border border-border/50 bg-card/50 text-sm outline-none focus:border-foreground/25 transition-colors placeholder:text-muted-foreground/60" />
        </div>

        <div class="flex gap-2 flex-wrap mb-3" role="group" aria-label="City">
          @for (c of ['All cities'].concat(cities()); track c) {
            <button (click)="setCity(c === 'All cities' ? null : c)" class="px-3.5 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1"
              [class]="(city() ?? 'All cities') === c ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground hover:text-foreground'">
              <lucide-icon [img]="MapPinIcon" class="w-2.5 h-2.5"></lucide-icon>{{ c }}
            </button>
          }
        </div>
        <div class="flex gap-2 flex-wrap mb-8" role="group" aria-label="Speciality">
          @for (s of ['All'].concat(specializations()); track s) {
            <button (click)="setSpec(s === 'All' ? null : s)" class="px-3.5 py-1.5 rounded-full text-xs font-medium transition-all"
              [class]="(spec() ?? 'All') === s ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground hover:text-foreground'">{{ s }}</button>
          }
        </div>

        @if (error()) {
          <div class="text-center py-12">
            <p class="text-sm text-muted-foreground mb-3">{{ error() }}</p>
            <button (click)="load()" class="px-4 py-2 rounded-lg border border-border text-sm hover:bg-secondary">Retry</button>
          </div>
        } @else {
          <p class="text-xs text-muted-foreground mb-4" aria-live="polite">{{ loading() ? 'Searching…' : lawyers().length + (lawyers().length === 1 ? ' lawyer' : ' lawyers') + ' found' }}</p>
          <div class="space-y-4" [class.opacity-60]="loading()">
            @for (l of lawyers(); track l.id) {
              <app-lawyer-card [lawyer]="l"></app-lawyer-card>
            } @empty {
              @if (!loading()) {
                <div class="text-center py-12 text-sm text-muted-foreground">No lawyers match these filters. <button (click)="clear()" class="underline underline-offset-2 text-foreground">Clear filters</button></div>
              }
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class DirectoryComponent implements OnInit {
  private api = inject(LawsService);
  private route = inject(ActivatedRoute);

  readonly lawyers = signal<Lawyer[]>([]);
  readonly cities = signal<string[]>([]);
  readonly specializations = signal<string[]>([]);
  readonly q = signal('');
  readonly city = signal<string | null>(null);
  readonly spec = signal<string | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  private timer: ReturnType<typeof setTimeout> | undefined;
  private seq = 0;

  readonly SearchIcon = Search;
  readonly MapPinIcon = MapPin;
  readonly InfoIcon = Info;

  ngOnInit() {
    const p = this.route.snapshot.queryParamMap;
    this.spec.set(p.get('spec'));
    this.city.set(p.get('city'));
    void this.load();
  }

  async load() {
    const seq = ++this.seq;
    this.loading.set(true);
    this.error.set('');
    try {
      const res = await this.api.lawyers({ q: this.q(), city: this.city(), specialization: this.spec() });
      if (seq !== this.seq) return;
      this.lawyers.set(res.lawyers);
      this.cities.set(res.cities);
      this.specializations.set(res.specializations);
    } catch (e) {
      if (seq === this.seq) this.error.set((e as ApiError).message);
    } finally {
      if (seq === this.seq) this.loading.set(false);
    }
  }

  onQuery(v: string) {
    this.q.set(v);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load(), 250);
  }

  setCity(c: string | null) {
    this.city.set(c);
    void this.load();
  }

  setSpec(s: string | null) {
    this.spec.set(s);
    void this.load();
  }

  clear() {
    this.q.set('');
    this.city.set(null);
    this.spec.set(null);
    void this.load();
  }
}
