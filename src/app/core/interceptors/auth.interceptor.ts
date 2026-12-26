import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

/** Adds the Firebase ID token (or the guest id) to every backend request. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);
  const auth = inject(AuthService);
  return from(auth.getIdToken()).pipe(
    switchMap((token) => {
      const headers: Record<string, string> = { 'X-Guest-Id': auth.guestId };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      return next(req.clone({ setHeaders: headers }));
    }),
  );
};
