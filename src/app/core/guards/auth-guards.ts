import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { planDestination, planFromParam } from '../../contexts/billing/application/plan-onboarding';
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

export function roleGuard(...roles: Role[]): CanActivateFn {
  return () => {
    const session = inject(SessionStore).current();
    return (session && roles.includes(session.role)) || inject(Router).createUrlTree(['/403']);
  };
}

export const buildingMemberGuard: CanActivateFn = (route) => {
  const buildingId = route.paramMap.get('buildingId');
  const session = inject(SessionStore).current();

  return (
    (buildingId !== null && session?.buildingIds.includes(buildingId) === true) ||
    inject(Router).createUrlTree(['/403'])
  );
};

export const guestGuard: CanActivateFn = (route) => {
  const session = inject(SessionStore).current();
  if (!session) return true;
  const plan = planFromParam(route.queryParamMap.get('plan'));
  const destination = planDestination(session, plan);
  const router = inject(Router);
  return destination
    ? router.createUrlTree(destination, { queryParams: { plan } })
    : router.parseUrl(roleHome[session.role]);
};

export function firstBuildingGuard(role: 'ADMINISTRATOR' | 'RESIDENT'): CanActivateFn {
  return () => {
    const first = inject(SessionStore).current()?.buildingIds[0];
    return first ? inject(Router).createUrlTree([roleHome[role], first]) : true;
  };
}
