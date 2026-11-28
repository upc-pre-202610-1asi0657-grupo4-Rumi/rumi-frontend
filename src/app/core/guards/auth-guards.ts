import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role, roleHome } from '../../contexts/iam/domain/auth';
import { SessionStore } from '../auth/session-store';

export const initialRouteGuard: CanActivateFn = () => {
  const session = inject(SessionStore).current();
  return inject(Router).parseUrl(session ? roleHome[session.role] : '/login');
};

export const authGuard: CanActivateFn = (_route, state) => {
  const sessions = inject(SessionStore);
  if (sessions.current()) return true;
  sessions.set(null);
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export function roleGuard(role: Role): CanActivateFn {
  return () =>
    inject(SessionStore).current()?.role === role || inject(Router).createUrlTree(['/403']);
}

export const buildingMemberGuard: CanActivateFn = (route) => {
  const buildingId = route.paramMap.get('buildingId');
  const session = inject(SessionStore).current();

  return (
    (buildingId !== null && session?.buildingIds.includes(buildingId) === true) ||
    inject(Router).createUrlTree(['/403'])
  );
};

export const guestGuard: CanActivateFn = () => {
  const session = inject(SessionStore).current();
  return session ? inject(Router).parseUrl(roleHome[session.role]) : true;
};

export function firstBuildingGuard(role: 'ADMINISTRATOR' | 'RESIDENT'): CanActivateFn {
  return () => {
    const first = inject(SessionStore).current()?.buildingIds[0];
    return first ? inject(Router).createUrlTree([roleHome[role], first]) : true;
  };
}
