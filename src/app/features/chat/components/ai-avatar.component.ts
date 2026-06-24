import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Scale } from 'lucide-angular';

@Component({
  selector: 'app-ai-avatar',
  standalone: true,
  host: { class: 'contents' },
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="relative w-28 h-28 sm:w-36 sm:h-36">
      <!-- Outer glow rings -->
      <div
        class="absolute inset-0 rounded-full border border-foreground/5 animate-avatar-ring-outer"
      ></div>
      <div
        class="absolute inset-2 rounded-full border border-foreground/5 animate-avatar-ring-inner"
      ></div>

      <!-- Inner glowing circle -->
      <div class="absolute inset-4 rounded-full bg-foreground/[0.03] animate-breathe"></div>

      <!-- Main avatar -->
      <div class="absolute inset-6 sm:inset-8 rounded-full bg-foreground flex items-center justify-center shadow-2xl animate-breathe">
        <lucide-icon [img]="ScaleIcon" class="w-6 h-6 sm:w-8 sm:h-8 text-background"></lucide-icon>
      </div>
    </div>
  `,
  styles: [`
    @keyframes avatar-ring-outer {
      0%, 100% { transform: scale(1); opacity: 0.2; }
      50% { transform: scale(1.1); opacity: 0; }
    }
    @keyframes avatar-ring-inner {
      0%, 100% { transform: scale(1); opacity: 0.15; }
      50% { transform: scale(1.08); opacity: 0; }
    }
    :host .animate-avatar-ring-outer {
      animation: avatar-ring-outer 2s ease-in-out infinite;
    }
    :host .animate-avatar-ring-inner {
      animation: avatar-ring-inner 2.5s ease-in-out infinite 0.3s;
    }
  `]
})
export class AIAvatarComponent {
  @Input() isSpeaking = false;
  readonly ScaleIcon = Scale;
}
