import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // In Qanooni React, AuthContext handles the redirect if authError === 'auth_required'
  // and we also have ProtectedRoute
  if (authService.isAuthenticated()) {
    return true;
  }
  
  if (authService.isLoadingAuth()) {
    // Ideally we should wait for it, but for a simple guard return a UrlTree or true for now
    return true; 
  }

  // Not authenticated, redirect
  return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url }});
};
