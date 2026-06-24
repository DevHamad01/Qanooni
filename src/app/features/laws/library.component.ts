import { Component, signal, computed, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, ArrowLeft, Scale, Search, ChevronRight, BookOpen, Shield, Gavel, Users, Home, Smartphone, Briefcase, ShoppingCart, FileText as FileTextIcon, LayoutGrid } from 'lucide-angular';
import { trigger, style, animate, transition } from '@angular/animations';

const CATEGORIES = [
  { id: 'All',           label: 'All Laws',        icon: LayoutGrid,   color: 'text-foreground',    bg: 'bg-foreground/8' },
  { id: 'Constitutional',label: 'Constitutional',  icon: Shield,       color: 'text-amber-600',     bg: 'bg-amber-50 dark:bg-amber-950/30' },
  { id: 'Criminal',      label: 'Criminal',        icon: Gavel,        color: 'text-red-600',       bg: 'bg-red-50 dark:bg-red-950/30' },
  { id: 'Civil',         label: 'Civil',           icon: FileTextIcon, color: 'text-blue-600',      bg: 'bg-blue-50 dark:bg-blue-950/30' },
  { id: 'Family',        label: 'Family',          icon: Users,        color: 'text-purple-600',    bg: 'bg-purple-50 dark:bg-purple-950/30' },
  { id: 'Property',      label: 'Property',        icon: Home,         color: 'text-green-600',     bg: 'bg-green-50 dark:bg-green-950/30' },
  { id: 'Digital',       label: 'Digital / Cyber', icon: Smartphone,   color: 'text-sky-600',       bg: 'bg-sky-50 dark:bg-sky-950/30' },
  { id: 'Labor',         label: 'Labor',           icon: Briefcase,    color: 'text-orange-600',    bg: 'bg-orange-50 dark:bg-orange-950/30' },
  { id: 'Consumer',      label: 'Consumer Rights', icon: ShoppingCart, color: 'text-teal-600',      bg: 'bg-teal-50 dark:bg-teal-950/30' },
];

const laws = [
  { category: 'Constitutional', title: 'Constitution of Pakistan 1973', description: 'The supreme law of Pakistan defining fundamental rights, structure of government, and citizens\' freedoms.', keyRights: ['Right to life & liberty (Art. 9)', 'Freedom of speech (Art. 19)', 'Right to fair trial (Art. 10A)', 'Protection against torture (Art. 14)'], articles: '280 Articles + Schedules', link: null, highlight: 'Fundamental Rights: Articles 8–28' },
  { category: 'Criminal', title: 'Pakistan Penal Code (PPC) 1860', description: 'The main criminal code covering offenses, punishments, and definitions of crimes in Pakistan.', keyRights: ['Sections 299–338: Offenses against body', 'Section 376: Rape & sexual violence', 'Section 420: Cheating', 'Section 468: Forgery'], articles: '511 Sections', link: null, highlight: 'Key: Sections 299–338 (Hudood), 375–376 (Sexual offenses)' },
  { category: 'Criminal', title: 'Code of Criminal Procedure (CrPC) 1898', description: 'Governs the procedural aspects of criminal law — how FIRs are filed, arrests made, and trials conducted.', keyRights: ['Section 154: FIR registration', 'Section 161: Police questioning rights', 'Section 169: Release on bail', 'Section 436: Bailable offenses'], articles: '565 Sections', link: null, highlight: 'Key: Section 154 (FIR), 436–439 (Bail)' },
  { category: 'Family', title: 'Muslim Family Laws Ordinance 1961', description: 'Regulates marriage, divorce, maintenance, and polygamy for Muslim families in Pakistan.', keyRights: ['Section 4: Succession rights', 'Section 6: Polygamy restrictions', 'Section 7: Divorce procedure (Talaq)', 'Section 9: Maintenance for wife'], articles: '10 Sections', link: null, highlight: 'Covers: Nikah, Talaq, Khula, Mehr, Child custody' },
  { category: 'Family', title: 'Guardians and Wards Act 1890', description: 'Governs child custody and guardianship disputes in Pakistan.', keyRights: ['Best interest of child principle', 'Mother\'s right to custody (hizanat)', 'Father\'s right to guardianship', 'Court intervention powers'], articles: '53 Sections', link: null, highlight: 'Key: Child welfare is paramount in all decisions' },
  { category: 'Property', title: 'Transfer of Property Act 1882', description: 'Governs the transfer of property (sale, mortgage, lease, gift) between living persons.', keyRights: ['Section 54: Sale of immovable property', 'Section 58: Mortgage rights', 'Section 105: Lease of property', 'Section 122: Gift regulations'], articles: '137 Sections', link: null, highlight: 'Key: Section 54 (Sale), 105–117 (Lease/Tenant rights)' },
  { category: 'Property', title: 'Punjab Rented Premises Act 2009', description: 'Protects tenant and landlord rights in Punjab, covering rent, eviction, and security deposits.', keyRights: ['Right to habitable premises', 'Security deposit return rights', 'Protection from unlawful eviction', 'Rent tribunal access'], articles: 'Province-specific', link: null, highlight: 'Key: Advance/deposit must be returned on vacation' },
  { category: 'Digital', title: 'Prevention of Electronic Crimes Act (PECA) 2016', description: 'Pakistan\'s cybercrime law covering online harassment, hate speech, data crimes, and digital fraud.', keyRights: ['Section 10: Cyberstalking', 'Section 20: Online defamation', 'Section 24: Data protection', 'Section 26: Spamming'], articles: '51 Sections', link: null, highlight: 'Key: Section 10 (Stalking), 20 (Defamation), 24 (Data)' },
  { category: 'Labor', title: 'Industrial & Commercial Employment Ordinance 1968', description: 'Governs employment contracts, termination, and worker rights in industrial and commercial sectors.', keyRights: ['Right to appointment letter', 'Gratuity on termination', 'Notice period requirements', 'Protection from wrongful dismissal'], articles: '22 Sections', link: null, highlight: 'Key: Employment terms, termination, gratuity rights' },
  { category: 'Labor', title: 'Minimum Wages Ordinance 1961', description: 'Establishes minimum wage standards for workers across different industries.', keyRights: ['Right to minimum wage', 'Non-deduction protections', 'Complaint mechanisms', 'Penalty for violation'], articles: 'Updated annually', link: null, highlight: 'Key: Employer must pay minimum wage or face penalties' },
  { category: 'Consumer', title: 'Consumer Protection Act 2019 (Federal)', description: 'Protects consumers from defective products, false advertising, and unfair trade practices.', keyRights: ['Right to safe products', 'Right to accurate information', 'Right to seek compensation', 'Access to Consumer Courts'], articles: '28 Sections', link: null, highlight: 'Key: File complaint at Consumer Protection Council/Court' },
  { category: 'Civil', title: 'Contract Act 1872', description: 'Defines what makes a valid contract and the rights/obligations arising from agreements.', keyRights: ['Free consent requirement', 'Right to void voidable contracts', 'Breach of contract remedies', 'Compensation rights'], articles: '238 Sections', link: null, highlight: 'Key: Sections 10–25 (Valid contract), 73–74 (Damages)' },
];

@Component({
  selector: 'app-law-card',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule],
  animations: [
    trigger('expandCollapse', [
      transition(':enter', [
        style({ height: 0, opacity: 0 }),
        animate('250ms ease-out', style({ height: '*', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ height: 0, opacity: 0 }))
      ])
    ]),
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(15px)' }),
        animate('400ms {{delay}}ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ], { params: { delay: 0 } })
    ])
  ],
  template: `
    <div [@fadeUp]="{ value: '', params: { delay: index * 40 } }" class="rounded-2xl border border-border/50 bg-card/50 overflow-hidden hover:border-border transition-all duration-200">
      <button (click)="expanded.set(!expanded())" class="w-full text-left p-5 flex items-start gap-4 focus:outline-none">
        <div class="w-10 h-10 rounded-xl bg-foreground/5 flex items-center justify-center shrink-0 mt-0.5">
          <lucide-icon [img]="BookOpenIcon" class="w-4 h-4 text-foreground/60"></lucide-icon>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{{ law.category }}</span>
              <h3 class="text-sm font-semibold mt-0.5 leading-snug">{{ law.title }}</h3>
            </div>
            <lucide-icon [img]="ChevronRightIcon" class="w-4 h-4 text-muted-foreground shrink-0 mt-1 transition-transform" [class.rotate-90]="expanded()"></lucide-icon>
          </div>
          <p class="text-xs text-muted-foreground mt-1.5 leading-relaxed line-clamp-2">{{ law.description }}</p>
        </div>
      </button>

      @if (expanded()) {
        <div [@expandCollapse] class="overflow-hidden">
          <div class="px-5 pb-5 border-t border-border/40 pt-4 space-y-4">
            <div class="inline-block px-3 py-1 rounded-full bg-foreground/5 text-xs text-muted-foreground">
              {{ law.highlight }}
            </div>
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Key Provisions</p>
              <ul class="space-y-1.5">
                @for (r of law.keyRights; track r) {
                  <li class="flex items-start gap-2 text-xs text-foreground/80">
                    <div class="w-1 h-1 rounded-full bg-foreground/40 mt-1.5 shrink-0"></div>
                    {{ r }}
                  </li>
                }
              </ul>
            </div>
            <div class="flex items-center justify-between pt-1">
              <span class="text-xs text-muted-foreground">{{ law.articles }}</span>
              <a routerLink="/chat" [queryParams]="{ q: 'Explain ' + law.title + ' in simple language' }" class="flex items-center gap-1.5 text-xs font-medium hover:text-foreground text-muted-foreground transition-colors">
                Ask AI about this law
                <lucide-icon [img]="ChevronRightIcon" class="w-3 h-3"></lucide-icon>
              </a>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class LawCardComponent {
  @Input() law: any;
  @Input() index = 0;
  
  expanded = signal(false);
  readonly BookOpenIcon = BookOpen;
  readonly ChevronRightIcon = ChevronRight;
}

@Component({
  selector: 'app-library',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, LucideAngularModule, LawCardComponent],
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('500ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <div class="min-h-screen bg-background pt-16">
      <div class="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div [@fadeUp] class="text-center mb-8">
          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight mb-3">Pakistani Law Reference</h1>
          <p class="text-muted-foreground max-w-lg mx-auto">
            Plain-language summaries of key Pakistani laws — know your rights before you need them.
          </p>
        </div>

        <!-- Search -->
        <div class="relative mb-6">
          <lucide-icon [img]="SearchIcon" class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"></lucide-icon>
          <input
            type="text"
            placeholder="Search laws, rights, or keywords..."
            [ngModel]="search()"
            (ngModelChange)="onSearchChange($event)"
            class="w-full pl-11 pr-4 py-3 rounded-xl border border-border/50 bg-card/50 text-sm outline-none focus:border-foreground/20 transition-colors placeholder:text-muted-foreground/60"
          />
        </div>

        <!-- Category filter pills -->
        <div class="flex gap-2 flex-wrap mb-8">
          @for (cat of categories; track cat.id) {
            <button
              (click)="activeCategory.set(cat.id)"
              class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all"
              [class.bg-foreground]="activeCategory() === cat.id"
              [class.text-background]="activeCategory() === cat.id"
              [class.bg-secondary]="activeCategory() !== cat.id"
              [class.text-muted-foreground]="activeCategory() !== cat.id"
              [class.hover:text-foreground]="activeCategory() !== cat.id"
            >
              <lucide-icon [img]="cat.icon" class="w-3 h-3"></lucide-icon>
              {{ cat.label }}
            </button>
          }
        </div>

        <!-- Active category header (when filtered) -->
        @if (activeCategory() !== 'All' && activeCat()) {
          <div class="flex items-center gap-2 mb-5">
            <div class="w-7 h-7 rounded-lg flex items-center justify-center {{ activeCat()!.bg }}">
              <lucide-icon [img]="activeCat()!.icon" class="w-3.5 h-3.5 {{ activeCat()!.color }}"></lucide-icon>
            </div>
            <h2 class="text-base font-semibold">{{ activeCat()!.label }} Laws</h2>
            <span class="text-xs text-muted-foreground ml-1">({{ filteredLaws().length }} {{ filteredLaws().length === 1 ? 'result' : 'results' }})</span>
            <button (click)="activeCategory.set('All')" class="ml-auto text-xs text-muted-foreground hover:text-foreground transition-colors">
              Clear ×
            </button>
          </div>
        }

        <!-- Search results header -->
        @if (search()) {
          <div class="flex items-center gap-2 mb-5 text-sm text-muted-foreground">
            <lucide-icon [img]="SearchIcon" class="w-3.5 h-3.5"></lucide-icon>
            <span>{{ filteredLaws().length }} result{{ filteredLaws().length !== 1 ? 's' : '' }} for "<strong class="text-foreground">{{ search() }}</strong>"</span>
          </div>
        }

        <!-- Grouped view -->
        @if (showGrouped()) {
          <div class="space-y-8">
            @for (cat of groupedCategories(); track cat.id) {
              <div>
                <div class="flex items-center gap-2 mb-3">
                  <div class="w-6 h-6 rounded-md flex items-center justify-center {{ cat.bg }}">
                    <lucide-icon [img]="cat.icon" class="w-3 h-3 {{ cat.color }}"></lucide-icon>
                  </div>
                  <h2 class="text-sm font-semibold">{{ cat.label }}</h2>
                  <div class="flex-1 h-px bg-border/50 ml-1"></div>
                  <button (click)="activeCategory.set(cat.id)" class="text-xs text-muted-foreground hover:text-foreground transition-colors">
                    See all →
                  </button>
                </div>
                <div class="space-y-2.5">
                  @for (law of getLawsByCategory(cat.id); track law.title; let i = $index) {
                    <app-law-card [law]="law" [index]="i"></app-law-card>
                  }
                </div>
              </div>
            }
          </div>
        } @else {
          <!-- Flat filtered list -->
          <div class="space-y-2.5">
            @if (filteredLaws().length === 0) {
              <div class="text-center py-16 text-muted-foreground text-sm">
                No laws found{{ search() ? ' for "' + search() + '"' : '' }}.
              </div>
            } @else {
              @for (law of filteredLaws(); track law.title; let i = $index) {
                <app-law-card [law]="law" [index]="i"></app-law-card>
              }
            }
          </div>
        }

        <div class="mt-10 p-4 rounded-xl bg-secondary/40 border border-border/30 text-center">
          <p class="text-xs text-muted-foreground">These are educational summaries. For complete legal text, refer to official government gazettes or consult a lawyer.</p>
        </div>
      </div>
    </div>
  `
})
export class LibraryComponent {
  search = signal('');
  activeCategory = signal('All');

  readonly categories = CATEGORIES;
  readonly ArrowLeftIcon = ArrowLeft;
  readonly ScaleIcon = Scale;
  readonly SearchIcon = Search;

  filteredLaws = computed(() => {
    const s = this.search().toLowerCase();
    const cat = this.activeCategory();
    return laws.filter(law => {
      const matchCategory = cat === 'All' || law.category === cat;
      const matchSearch = !s || law.title.toLowerCase().includes(s) || law.description.toLowerCase().includes(s);
      return matchCategory && matchSearch;
    });
  });

  showGrouped = computed(() => this.activeCategory() === 'All' && !this.search());
  
  groupedCategories = computed(() => 
    CATEGORIES.filter(c => c.id !== 'All' && laws.some(l => l.category === c.id))
  );

  activeCat = computed(() => CATEGORIES.find(c => c.id === this.activeCategory()));

  onSearchChange(val: string) {
    this.search.set(val);
    if (val) this.activeCategory.set('All');
  }

  getLawsByCategory(catId: string) {
    return laws.filter(l => l.category === catId);
  }
}
