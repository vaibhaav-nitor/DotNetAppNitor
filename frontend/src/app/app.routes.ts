import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Sign in',
    loadComponent: () => import('./pages/login').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: 'Create account',
    loadComponent: () => import('./pages/register').then((m) => m.RegisterPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', title: 'Dashboard', loadComponent: () => import('./pages/dashboard').then((m) => m.DashboardPage) },
      { path: 'equipment', title: 'Equipment', loadComponent: () => import('./pages/equipment').then((m) => m.EquipmentPage) },
      { path: 'categories', title: 'Categories', loadComponent: () => import('./pages/categories').then((m) => m.CategoriesPage) },
      { path: 'groups', title: 'Groups', loadComponent: () => import('./pages/groups').then((m) => m.GroupsPage) },
      { path: 'account', title: 'My account', loadComponent: () => import('./pages/account').then((m) => m.AccountPage) },
    ],
  },
  { path: '**', title: 'Not found', loadComponent: () => import('./pages/not-found').then((m) => m.NotFoundPage) },
];
