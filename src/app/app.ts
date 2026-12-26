import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { FooterComponent } from './layouts/footer/footer.component';
import { NavbarComponent } from './layouts/navbar/navbar.component';

const NO_FOOTER = ['/chat', '/scan', '/auth'];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, FooterComponent],
  templateUrl: './app.html',
  host: { class: 'block w-full' },
})
export class App {
  readonly authService = inject(AuthService);
  private router = inject(Router);

  readonly showFooter = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => !NO_FOOTER.some((p) => e.urlAfterRedirects.startsWith(p))),
    ),
    { initialValue: true },
  );

  constructor() {
    // hide the static splash screen from index.html once auth state is known
    void this.authService.ready.then(() => window.dispatchEvent(new CustomEvent('app-ready')));
  }
}
