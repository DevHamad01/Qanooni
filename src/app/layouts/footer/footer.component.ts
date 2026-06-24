import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, Scale } from 'lucide-angular';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <footer class="border-t border-border/50 py-16 px-6">
      <div class="max-w-7xl mx-auto">
        <div class="flex flex-col md:flex-row justify-between items-start gap-12 mb-12">
          <!-- Brand -->
          <div class="max-w-xs">
            <div class="flex items-center gap-2.5 mb-4">
              <div class="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center">
                <lucide-icon [img]="ScaleIcon" class="w-4 h-4 text-background"></lucide-icon>
              </div>
              <span class="font-semibold text-lg tracking-tight">Qanoon AI</span>
            </div>
            <p class="text-sm text-muted-foreground leading-relaxed">
              AI-powered legal awareness for the people of Pakistan. Understand your rights. Take informed action.
            </p>
          </div>

          <!-- Links -->
          <div class="flex gap-16">
            <div>
              <h4 class="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">Platform</h4>
              <div class="space-y-3">
                <a href="#features" class="block text-sm text-foreground/70 hover:text-foreground transition-colors">Features</a>
                <a routerLink="/chat" class="block text-sm text-foreground/70 hover:text-foreground transition-colors">AI Chat</a>
                <a href="#faq" class="block text-sm text-foreground/70 hover:text-foreground transition-colors">FAQ</a>
              </div>
            </div>
            <div>
              <h4 class="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">Legal</h4>
              <div class="space-y-3">
                <a href="#" class="block text-sm text-foreground/70 hover:text-foreground transition-colors">Privacy Policy</a>
                <a href="#" class="block text-sm text-foreground/70 hover:text-foreground transition-colors">Terms of Service</a>
                <a href="#" class="block text-sm text-foreground/70 hover:text-foreground transition-colors">Disclaimer</a>
              </div>
            </div>
          </div>
        </div>

        <!-- Bottom -->
        <div class="pt-8 border-t border-border/50 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p class="text-xs text-muted-foreground">
            © 2026 Qanoon AI. All rights reserved.
          </p>
          <p class="text-xs text-muted-foreground">
            This is an educational AI tool — not a substitute for professional legal advice.
          </p>
        </div>
      </div>
    </footer>
  `
})
export class FooterComponent {
  readonly ScaleIcon = Scale;
}
