import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Session } from '../../contexts/iam/domain/auth';
import { SessionStore } from '../auth/session-store';
import {
  authGuard,
  buildingMemberGuard,
  firstBuildingGuard,
  initialRouteGuard,
  roleGuard,
} from './auth-guards';

@Component({ template: '' })
class Screen {}

const admin: Session = {
  userId: 'admin',
  email: 'admin@example.test',
  role: 'ADMINISTRATOR',
  token: 'test-session',
  expiresAt: '2099-01-01T00:00:00.000Z',
  buildingIds: ['one', 'two'],
};

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: '', pathMatch: 'full', canActivate: [initialRouteGuard], component: Screen },
        { path: 'login', component: Screen },
        { path: '403', component: Screen },
        {
          path: 'building',
          pathMatch: 'full',
          canActivate: [authGuard, roleGuard('ADMINISTRATOR'), firstBuildingGuard('ADMINISTRATOR')],
          component: Screen,
        },
        {
          path: 'building/:buildingId',
          canActivate: [authGuard, roleGuard('ADMINISTRATOR'), buildingMemberGuard],
          component: Screen,
        },
      ]),
    ],
  });
});

afterEach(() => sessionStorage.removeItem('rumi.session'));

describe('role routing', () => {
  it('sends guests from the root to login', async () => {
    await RouterTestingHarness.create('/');
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('preserves the intended route for a guest', async () => {
    await RouterTestingHarness.create('/building/two');
    const router = TestBed.inject(Router);
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/building/two');
  });

  it('selects the first building and allows accessible building IDs', async () => {
    TestBed.inject(SessionStore).set(admin);
    const harness = await RouterTestingHarness.create('/');
    expect(TestBed.inject(Router).url).toBe('/building/one');
    await harness.navigateByUrl('/building/two');
    expect(TestBed.inject(Router).url).toBe('/building/two');
    await harness.navigateByUrl('/building/unassigned');
    expect(TestBed.inject(Router).url).toBe('/403');
  });

  it('keeps administrators without buildings on the empty route', async () => {
    TestBed.inject(SessionStore).set({ ...admin, buildingIds: [] });
    await RouterTestingHarness.create('/building');
    expect(TestBed.inject(Router).url).toBe('/building');
  });

  it('rejects the wrong role even if it has the building in its claims', async () => {
    TestBed.inject(SessionStore).set({ ...admin, role: 'RESIDENT' });
    await RouterTestingHarness.create('/building/one');
    expect(TestBed.inject(Router).url).toBe('/403');
  });
});
