import { Component, inject, signal } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { NavbarComponent } from './layouts/navbar/navbar.component';
import { FooterComponent } from './layouts/footer/footer.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, FooterComponent],
  templateUrl: './app.html',
  host: { class: 'block w-full' }
})
export class App {
  authService = inject(AuthService);
  router = inject(Router);
  showFooter = signal(true);

  constructor() {
    // Dispatch app-ready event to hide splash screen
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('app-ready'));
    }, 100);

    this.router.events.subscribe(() => {
      const url = this.router.url;
      // Hide footer only on chat and scan pages
      this.showFooter.set(
        !url.startsWith('/chat') &&
        !url.startsWith('/scan')
      );
    });
  }
}
