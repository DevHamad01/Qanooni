import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'Qanoon AI — Know your rights under Pakistani law',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'chat',
    title: 'Chat · Qanoon AI',
    loadComponent: () => import('./features/chat/chat.component').then((m) => m.ChatComponent),
    canActivate: [authGuard],
  },
  {
    path: 'scan',
    title: 'Document Analysis · Qanoon AI',
    loadComponent: () => import('./features/documents/scan.component').then((m) => m.ScanComponent),
    canActivate: [authGuard],
  },
  {
    path: 'laws',
    title: 'Law Library · Qanoon AI',
    loadComponent: () => import('./features/laws/library.component').then((m) => m.LibraryComponent),
  },
  {
    path: 'lawyers',
    title: 'Find a Lawyer · Qanoon AI',
    loadComponent: () => import('./features/lawyers/directory.component').then((m) => m.DirectoryComponent),
  },
  {
    path: 'legal',
    title: 'Privacy, Terms & Disclaimer · Qanoon AI',
    loadComponent: () => import('./features/legal/legal.component').then((m) => m.LegalComponent),
  },
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        title: 'Sign in · Qanoon AI',
        loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'register',
        title: 'Create account · Qanoon AI',
        loadComponent: () => import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
      },
      { path: '', pathMatch: 'full', redirectTo: 'login' },
    ],
  },
  {
    path: '**',
    title: 'Page not found · Qanoon AI',
    loadComponent: () => import('./core/errors/not-found.component').then((m) => m.NotFoundComponent),
  },
];
