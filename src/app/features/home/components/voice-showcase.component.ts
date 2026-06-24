import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Mic } from 'lucide-angular';
import { InViewDirective } from '../../../shared/directives/in-view.directive';
import { trigger, style, animate, transition } from '@angular/animations';

@Component({
  selector: 'app-voice-showcase',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, LucideAngularModule, InViewDirective],
  animations: [
    trigger('fadeUp', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('600ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ]),
    trigger('fadeUpDelayed', [
      transition('void => true', [
        style({ opacity: 0, transform: 'translateY(30px)' }),
        animate('800ms 200ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
  template: `
    <section class="py-32 px-6 relative">
      <div class="absolute inset-0 bg-gradient-to-b from-transparent via-secondary/30 to-transparent"></div>
      <div class="max-w-4xl mx-auto relative z-10">
        <div appInView (inView)="isVisible = $event" [rootMargin]="'-100px'" class="text-center mb-16">
          @if (isVisible) {
            <div [@fadeUp]="true">
              <span class="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4 block">Voice AI</span>
              <h2 class="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4">
                Speak Naturally.
                <br />Get Answers Instantly.
              </h2>
              <p class="text-muted-foreground max-w-lg mx-auto text-lg">
                Just talk to Qanoon AI like you'd talk to a friend. It understands Urdu, Roman Urdu, and English.
              </p>
            </div>
          }
        </div>

        <div appInView (inView)="isCardVisible = $event" [rootMargin]="'-100px'">
          @if (isCardVisible) {
            <div [@fadeUpDelayed]="true" class="rounded-3xl border border-border/50 bg-card/80 backdrop-blur-xl p-12 text-center shadow-2xl shadow-foreground/[0.03]">
              <!-- Central orb -->
              <div class="relative w-32 h-32 mx-auto mb-8">
                <div class="absolute inset-0 rounded-full bg-foreground/5 animate-breathe"></div>
                <div class="absolute inset-2 rounded-full bg-foreground/5 animate-breathe" style="animation-delay: 0.5s"></div>
                <div class="absolute inset-0 flex items-center justify-center">
                  <div class="w-16 h-16 rounded-full bg-foreground flex items-center justify-center">
                    <lucide-icon [img]="MicIcon" class="w-6 h-6 text-background"></lucide-icon>
                  </div>
                </div>
                <!-- Pulse rings -->
                <div class="absolute inset-0 rounded-full border-2 border-foreground/10 animate-pulse-ring"></div>
                <div class="absolute inset-0 rounded-full border-2 border-foreground/5 animate-pulse-ring" style="animation-delay: 1s"></div>
              </div>

              <!-- Waveform -->
              <div class="flex items-center justify-center gap-[3px] h-16">
                @for (bar of waveformBars; track $index) {
                  <div
                    class="w-[3px] rounded-full bg-foreground/20"
                    [style.height.px]="bar.height"
                    [style.animation]="'waveform ' + bar.duration + 's ease-in-out ' + bar.delay + 's infinite'"
                  ></div>
                }
              </div>

              <p class="text-sm text-muted-foreground mt-6">
                "Mera landlord advance wapis nahi de raha..."
              </p>
              <p class="text-xs text-muted-foreground/60 mt-2">
                Voice recognition active — speaking in Roman Urdu
              </p>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    @keyframes waveform {
      0%, 100% { height: 8px; }
      50% { height: var(--target-height, 40px); }
    }
  `]
})
export class VoiceShowcaseComponent implements OnInit {
  readonly MicIcon = Mic;
  isVisible = false;
  isCardVisible = false;
  waveformBars: { height: number; duration: number; delay: number }[] = [];

  ngOnInit() {
    this.waveformBars = Array.from({ length: 32 }, (_, i) => ({
      height: 8,
      duration: 1 + Math.random() * 0.5,
      delay: i * 0.05
    }));
  }
}
