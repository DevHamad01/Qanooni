import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';
import { LucideAngularModule, ArrowRight, Shield, MessageCircle, Scale } from 'lucide-angular';

@Component({
  selector: 'app-floating-card',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, LucideAngularModule],
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('800ms {{delay}}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)', style({ opacity: 1, transform: 'translateY(0)' }))
      ], { params: { delay: 0 } })
    ])
  ],
  template: `
    <div [@fadeUp]="{ value: '', params: { delay: delayMs } }" class="absolute {{className}}">
      <div 
        class="animate-float bg-background/60 backdrop-blur-xl border border-border/50 rounded-2xl px-4 py-3 shadow-lg flex items-center gap-3"
        [style.animationDelay]="(delayMs / 1000) + 's'"
      >
        <div class="w-9 h-9 rounded-xl bg-foreground/5 flex items-center justify-center">
          <lucide-icon [img]="img" class="w-4 h-4 text-foreground/70"></lucide-icon>
        </div>
        <span class="text-xs font-medium text-foreground/70">{{label}}</span>
      </div>
    </div>
  `
})
export class FloatingCardComponent {
  @Input() img: any;
  @Input() label: string = '';
  @Input() className: string = '';
  @Input() delayMs: number = 0;
}

@Component({
  selector: 'app-hero-section',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, RouterLink, LucideAngularModule, FloatingCardComponent],
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY({{y}}px)' }),
        animate('{{duration}}ms {{delay}}ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ], { params: { y: 20, duration: 600, delay: 0 } })
    ])
  ],
  template: `
    <section class="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      <!-- Background gradient -->
      <div class="absolute inset-0">
        <div class="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-gradient-to-b from-foreground/[0.03] to-transparent blur-3xl"></div>
        <div class="absolute bottom-0 left-1/4 w-[600px] h-[600px] rounded-full bg-gradient-to-t from-foreground/[0.02] to-transparent blur-3xl"></div>
      </div>

      <!-- Grid pattern -->
      <div class="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[size:60px_60px]"></div>

      <div class="relative z-10 max-w-7xl mx-auto px-6 text-center">
        <!-- Badge -->
        <div [@fadeUp]="{ value: '', params: { y: 20, duration: 600, delay: 0 } }" class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-border/80 bg-background/50 backdrop-blur-sm mb-8">
          <div class="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
          <span class="text-xs font-medium text-muted-foreground">AI-Powered Legal Guidance for Pakistan</span>
        </div>

        <!-- Headline -->
        <h1 [@fadeUp]="{ value: '', params: { y: 30, duration: 800, delay: 100 } }" class="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight leading-[0.95] mb-6">
          Understand Your
          <br />
          <span class="bg-gradient-to-r from-foreground via-foreground/80 to-foreground/50 bg-clip-text text-transparent">
            Rights Before
          </span>
          <br />
          It's Too Late.
        </h1>

        <!-- Subheading -->
        <p [@fadeUp]="{ value: '', params: { y: 20, duration: 800, delay: 250 } }" class="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
          An AI-powered legal assistant built for the people of Pakistan.
          Ask in Urdu, Roman Urdu, or English — get clear, simple answers.
        </p>

        <!-- CTA Buttons -->
        <div [@fadeUp]="{ value: '', params: { y: 20, duration: 800, delay: 400 } }" class="flex flex-col sm:flex-row items-center justify-center gap-4">
          <a routerLink="/chat" class="group flex items-center gap-2 px-7 py-3.5 text-sm font-medium bg-foreground text-background rounded-full hover:opacity-90 transition-all duration-300">
            Start Talking to AI
            <lucide-icon [img]="ArrowRightIcon" class="w-4 h-4 group-hover:translate-x-0.5 transition-transform"></lucide-icon>
          </a>
          <a routerLink="/" fragment="solution" class="px-7 py-3.5 text-sm font-medium text-foreground border border-border rounded-full hover:bg-secondary transition-all duration-300">
            Learn More
          </a>
        </div>

        <!-- Floating cards -->
        <div class="relative mt-20 h-32 hidden md:block">
          <app-floating-card [img]="ShieldIcon" label="Privacy First" className="left-[10%] top-0" [delayMs]="800"></app-floating-card>
          <app-floating-card [img]="MessageCircleIcon" label="Urdu & English" className="right-[10%] top-4" [delayMs]="1000"></app-floating-card>
          <app-floating-card [img]="ScaleIcon" label="Pakistani Law" className="left-[30%] bottom-0" [delayMs]="1200"></app-floating-card>
        </div>
      </div>
    </section>
  `
})
export class HeroSectionComponent {
  readonly ArrowRightIcon = ArrowRight;
  readonly ShieldIcon = Shield;
  readonly MessageCircleIcon = MessageCircle;
  readonly ScaleIcon = Scale;
}
