import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { authGuard, guestGuard, initialRouteGuard, roleGuard } from './core/guards/auth-guards';

const authPage = () => import('./shells/public/auth-page').then((module) => module.AuthPage);
const statusPage = () => import('./shells/public/status-page').then((module) => module.StatusPage);

export const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [initialRouteGuard], children: [] },
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'auth.login.title',
    data: { mode: 'login' },
    loadComponent: authPage,
  },
  {
    path: 'register/resident',
    canActivate: [guestGuard],
    title: 'auth.resident.title',
    data: { mode: 'resident' },
    loadComponent: authPage,
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: 'auth.administrator.title',
    data: { mode: 'administrator' },
    loadComponent: authPage,
  },
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    title: 'auth.forgot.title',
    data: { mode: 'forgot' },
    loadComponent: authPage,
  },
  {
    path: 'reset-password',
    title: 'auth.reset.title',
    data: { mode: 'reset' },
    loadComponent: authPage,
  },
  {
    path: 'invitacion',
    pathMatch: 'full',
    redirectTo: ({ fragment }) =>
      inject(Router).createUrlTree(['/invitation'], { fragment: fragment ?? undefined }),
  },
  {
    path: 'invitation',
    title: 'join.title',
    loadComponent: () => import('./shells/public/invitation-page').then((m) => m.InvitationPage),
  },
  {
    path: 'offline',
    title: 'status.offline.title',
    data: { status: 'offline' },
    loadComponent: statusPage,
  },
  {
    path: '403',
    title: 'status.forbidden.title',
    data: { status: 'forbidden' },
    loadComponent: statusPage,
  },
  {
    path: '404',
    title: 'status.notFound.title',
    data: { status: 'notFound' },
    loadComponent: statusPage,
  },
  {
    path: 'alerts/:alertId',
    canActivate: [authGuard],
    title: 'alerts.details',
    loadComponent: () =>
      import('./contexts/notification/presentation/alert-link-page').then((m) => m.AlertLinkPage),
  },
  {
    path: 'building',
    canActivate: [authGuard, roleGuard('ADMINISTRATOR')],
    loadChildren: () =>
      import('./shells/building/building.routes').then((module) => module.buildingRoutes),
  },
  {
    path: 'resident',
    canActivate: [authGuard, roleGuard('RESIDENT')],
    loadChildren: () =>
      import('./shells/resident/resident.routes').then((module) => module.residentRoutes),
  },
  {
    path: 'platform',
    canActivate: [authGuard, roleGuard('PLATFORM_ADMIN', 'PLATFORM_SUPPORT')],
    loadChildren: () =>
      import('./shells/platform/platform.routes').then((module) => module.platformRoutes),
  },
  { path: '**', redirectTo: '404' },
];
