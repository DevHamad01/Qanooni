import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'chat',
    loadComponent: () => import('./features/chat/chat.component').then((m) => m.ChatComponent),
    canActivate: [authGuard]
  },
  {
    path: 'scan',
    loadComponent: () => import('./features/documents/scan.component').then((m) => m.ScanComponent),
    canActivate: [authGuard]
  },
  {
    path: 'laws',
    loadComponent: () => import('./features/laws/library.component').then((m) => m.LibraryComponent),
    canActivate: [authGuard]
  },
  {
    path: 'lawyers',
    loadComponent: () => import('./features/lawyers/directory.component').then((m) => m.DirectoryComponent),
    canActivate: [authGuard]
  },
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./core/errors/not-found.component').then((m) => m.NotFoundComponent),
  },
];
