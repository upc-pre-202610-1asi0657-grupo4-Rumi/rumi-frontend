import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { SessionStore } from '../../core/auth/session-store';
import { appConfig } from '../../core/config/app.config';

afterEach(() => {
  sessionStorage.removeItem('rumi.session');
  localStorage.removeItem('rumi.language');
});

describe('building shell', () => {
  it('renders the first building layout when starting at the building root', async () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    TestBed.inject(SessionStore).set({
      userId: 'admin',
      email: 'admin@example.test',
      role: 'ADMINISTRATOR',
      token: 'test-session',
      expiresAt: '2099-01-01T00:00:00.000Z',
      buildingIds: ['first', 'second'],
    });

    const harness = await RouterTestingHarness.create('/building');
    expect(TestBed.inject(Router).url).toBe('/building/first');
    expect(harness.routeNativeElement?.querySelector('mat-select')).not.toBeNull();
    expect(harness.routeNativeElement?.querySelector('main h1')).not.toBeNull();
  });
});
