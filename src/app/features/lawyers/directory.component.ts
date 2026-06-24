import { Component, signal, computed, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, ArrowLeft, Scale, Search, MapPin, Star, MessageCircle } from 'lucide-angular';
import { trigger, style, animate, transition } from '@angular/animations';

const specializations = ['All', 'Criminal', 'Family', 'Property', 'Corporate', 'Cybercrime', 'Labor', 'Consumer'];
const cities = ['All Cities', 'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Peshawar', 'Quetta', 'Faisalabad'];

const lawyers = [
  { name: 'Adv. Sadia Tariq', specializations: ['Family', 'Property'], city: 'Lahore', experience: '12 years', rating: 4.9, reviews: 87, languages: ['Urdu', 'English', 'Punjabi'], bio: 'Expert in family law matters including divorce, custody, inheritance, and property disputes. Known for a compassionate and client-focused approach.', fee: 'Rs. 5,000 / consultation', available: true, initials: 'ST' },
  { name: 'Adv. Kamran Akhtar', specializations: ['Criminal', 'Cybercrime'], city: 'Islamabad', experience: '18 years', rating: 4.8, reviews: 142, languages: ['Urdu', 'English'], bio: 'Senior criminal lawyer with extensive experience in High Court and Supreme Court proceedings. Specializes in cybercrime cases under PECA 2016.', fee: 'Rs. 8,000 / consultation', available: true, initials: 'KA' },
  { name: 'Adv. Fatima Noor', specializations: ['Labor', 'Consumer'], city: 'Karachi', experience: '9 years', rating: 4.7, reviews: 63, languages: ['Urdu', 'English', 'Sindhi'], bio: 'Specializes in labor disputes, wrongful termination, and consumer rights cases. Active advocate for workers\' rights across Sindh.', fee: 'Rs. 4,000 / consultation', available: false, initials: 'FN' },
  { name: 'Adv. Usman Ghani', specializations: ['Property', 'Corporate'], city: 'Lahore', experience: '22 years', rating: 4.9, reviews: 211, languages: ['Urdu', 'English'], bio: 'One of Lahore\'s most experienced property and corporate lawyers. Handles real estate transactions, company law, and commercial disputes.', fee: 'Rs. 12,000 / consultation', available: true, initials: 'UG' },
  { name: 'Adv. Hira Malik', specializations: ['Family', 'Criminal'], city: 'Rawalpindi', experience: '7 years', rating: 4.6, reviews: 44, languages: ['Urdu', 'English', 'Pashto'], bio: 'Young and passionate lawyer with strong track record in family court matters. Provides affordable legal guidance for women and youth.', fee: 'Rs. 3,000 / consultation', available: true, initials: 'HM' },
  { name: 'Adv. Tariq Mehmood', specializations: ['Criminal', 'Consumer'], city: 'Faisalabad', experience: '14 years', rating: 4.7, reviews: 98, languages: ['Urdu', 'Punjabi'], bio: 'Experienced criminal defense attorney with extensive knowledge of Punjab courts. Also handles consumer protection cases and FIR-related matters.', fee: 'Rs. 4,500 / consultation', available: true, initials: 'TM' },
  { name: 'Adv. Anisa Baig', specializations: ['Cybercrime', 'Corporate'], city: 'Karachi', experience: '8 years', rating: 4.8, reviews: 56, languages: ['Urdu', 'English'], bio: 'Emerging expert in digital law and PECA 2016 cases. Also advises startups and businesses on legal compliance and corporate structuring.', fee: 'Rs. 7,000 / consultation', available: false, initials: 'AB' },
  { name: 'Adv. Zulfiqar Ali', specializations: ['Property', 'Labor'], city: 'Peshawar', experience: '16 years', rating: 4.6, reviews: 77, languages: ['Urdu', 'Pashto', 'English'], bio: 'Seasoned property and labor lawyer serving KPK. Deep understanding of local customs, tribal law nuances, and provincial regulations.', fee: 'Rs. 3,500 / consultation', available: true, initials: 'ZA' },
];

@Component({
  selector: 'app-lawyer-card',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule],
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(15px)' }),
        animate('400ms {{delay}}ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ], { params: { delay: 0 } })
    ])
  ],
  template: `
    <div [@fadeUp]="{ value: '', params: { delay: index * 50 } }" class="p-5 rounded-2xl border border-border/50 bg-card/50 hover:border-border hover:shadow-md transition-all duration-200">
      <div class="flex items-start gap-4">
        <!-- Avatar -->
        <div class="w-12 h-12 rounded-2xl bg-foreground flex items-center justify-center shrink-0">
          <span class="text-sm font-bold text-background">{{ lawyer.initials }}</span>
        </div>

        <div class="flex-1 min-w-0">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h3 class="text-sm font-semibold">{{ lawyer.name }}</h3>
              <div class="flex items-center gap-1.5 mt-0.5">
                <lucide-icon [img]="MapPinIcon" class="w-3 h-3 text-muted-foreground"></lucide-icon>
                <span class="text-xs text-muted-foreground">{{ lawyer.city }}</span>
                <span class="text-muted-foreground/30">·</span>
                <span class="text-xs text-muted-foreground">{{ lawyer.experience }}</span>
              </div>
            </div>
            <div class="px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0"
                 [ngClass]="lawyer.available ? 'bg-green-500/10 text-green-600' : 'bg-muted text-muted-foreground'">
              {{ lawyer.available ? 'Available' : 'Busy' }}
            </div>
          </div>

          <!-- Specializations -->
          <div class="flex flex-wrap gap-1.5 mt-2.5">
            @for (s of lawyer.specializations; track s) {
              <span class="px-2 py-0.5 rounded-full bg-secondary text-xs text-foreground/70">{{ s }}</span>
            }
          </div>

          <p class="text-xs text-muted-foreground mt-2.5 leading-relaxed">{{ lawyer.bio }}</p>

          <div class="flex items-center justify-between mt-3 pt-3 border-t border-border/40">
            <div class="flex items-center gap-3">
              <div class="flex items-center gap-1">
                <lucide-icon [img]="StarIcon" class="w-3.5 h-3.5 fill-foreground text-foreground"></lucide-icon>
                <span class="text-xs font-semibold">{{ lawyer.rating }}</span>
                <span class="text-xs text-muted-foreground">({{ lawyer.reviews }})</span>
              </div>
              <span class="text-xs text-muted-foreground">{{ lawyer.fee }}</span>
            </div>
            <a routerLink="/chat" class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-medium hover:opacity-90 transition-opacity">
              <lucide-icon [img]="MessageCircleIcon" class="w-3 h-3"></lucide-icon>
              Consult AI First
            </a>
          </div>

          <!-- Languages -->
          <p class="text-[10px] text-muted-foreground/60 mt-2">
            Speaks: {{ lawyer.languages.join(', ') }}
          </p>
        </div>
      </div>
    </div>
  `
})
export class LawyerCardComponent {
  @Input() lawyer: any;
  @Input() index = 0;

  readonly MapPinIcon = MapPin;
  readonly StarIcon = Star;
  readonly MessageCircleIcon = MessageCircle;
}

@Component({
  selector: 'app-directory',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, LucideAngularModule, LawyerCardComponent],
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
      <div class="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div [@fadeUp] class="text-center mb-10">
          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight mb-3">Find a Lawyer</h1>
          <p class="text-muted-foreground max-w-lg mx-auto">
            Connect with experienced Pakistani lawyers. Use Qanoon AI first to understand your situation, then consult a professional.
          </p>
        </div>

        <!-- Search -->
        <div class="relative mb-4">
          <lucide-icon [img]="SearchIcon" class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"></lucide-icon>
          <input
            type="text"
            placeholder="Search by name or specialty..."
            [(ngModel)]="search"
            class="w-full pl-11 pr-4 py-3 rounded-xl border border-border/50 bg-card/50 text-sm outline-none focus:border-foreground/20 transition-colors placeholder:text-muted-foreground/60"
          />
        </div>

        <!-- City filter -->
        <div class="flex gap-2 flex-wrap mb-3">
          @for (c of cities; track c) {
            <button
              (click)="activeCity.set(c)"
              class="px-3.5 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1"
              [class.bg-foreground]="activeCity() === c"
              [class.text-background]="activeCity() === c"
              [class.bg-secondary]="activeCity() !== c"
              [class.text-muted-foreground]="activeCity() !== c"
              [class.hover:text-foreground]="activeCity() !== c"
            >
              <lucide-icon [img]="MapPinIcon" class="w-2.5 h-2.5"></lucide-icon>
              {{ c }}
            </button>
          }
        </div>

        <!-- Specialization filter -->
        <div class="flex gap-2 flex-wrap mb-8">
          @for (s of specializations; track s) {
            <button
              (click)="activeSpec.set(s)"
              class="px-3.5 py-1.5 rounded-full text-xs font-medium transition-all"
              [class.bg-foreground]="activeSpec() === s"
              [class.text-background]="activeSpec() === s"
              [class.bg-secondary]="activeSpec() !== s"
              [class.text-muted-foreground]="activeSpec() !== s"
              [class.hover:text-foreground]="activeSpec() !== s"
            >
              {{ s }}
            </button>
          }
        </div>

        <!-- Results count -->
        <p class="text-xs text-muted-foreground mb-4">{{ filtered().length }} lawyer{{ filtered().length !== 1 ? 's' : '' }} found</p>

        <!-- Lawyer cards -->
        <div class="space-y-4">
          @if (filtered().length === 0) {
            <div class="text-center py-16 text-muted-foreground text-sm">No lawyers found matching your criteria.</div>
          } @else {
            @for (lawyer of filtered(); track lawyer.name; let i = $index) {
              <app-lawyer-card [lawyer]="lawyer" [index]="i"></app-lawyer-card>
            }
          }
        </div>

        <div class="mt-10 p-4 rounded-xl bg-secondary/40 border border-border/30 text-center">
          <p class="text-xs text-muted-foreground">
            Listings are for reference only. Qanoon AI does not endorse or guarantee any lawyer's services. Always verify credentials through the Pakistan Bar Council.
          </p>
        </div>
      </div>
    </div>
  `
})
export class DirectoryComponent {
  search = signal('');
  activeSpec = signal('All');
  activeCity = signal('All Cities');

  readonly specializations = specializations;
  readonly cities = cities;
  
  readonly ArrowLeftIcon = ArrowLeft;
  readonly ScaleIcon = Scale;
  readonly SearchIcon = Search;
  readonly MapPinIcon = MapPin;

  filtered = computed(() => {
    const s = this.search().toLowerCase();
    const spec = this.activeSpec();
    const city = this.activeCity();

    return lawyers.filter(l => {
      const matchSpec = spec === 'All' || l.specializations.includes(spec);
      const matchCity = city === 'All Cities' || l.city === city;
      const matchSearch = !s || l.name.toLowerCase().includes(s) || l.bio.toLowerCase().includes(s);
      return matchSpec && matchCity && matchSearch;
    });
  });
}
