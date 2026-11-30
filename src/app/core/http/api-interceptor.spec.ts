import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Notifications } from '../../shared/presentation/notifications';
import { SessionStore } from '../auth/session-store';
import { apiInterceptor } from './api-interceptor';
import { LoadingService } from './loading-service';

const router = { url: '/building/one', navigate: vi.fn().mockResolvedValue(true) };
const notifications = { show: vi.fn() };
const subscription = { error: () => undefined };

beforeEach(() => {
  vi.clearAllMocks();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([apiInterceptor])),
      provideHttpClientTesting(),
      { provide: Router, useValue: router },
      { provide: Notifications, useValue: notifications },
    ],
  });
  TestBed.inject(SessionStore).set({
    userId: 'user',
    email: 'admin@example.test',
    role: 'ADMINISTRATOR',
    token: 'test-session',
    expiresAt: '2099-01-01T00:00:00.000Z',
    buildingIds: ['one'],
  });
});

afterEach(() => {
  TestBed.inject(HttpTestingController).verify();
  sessionStorage.removeItem('rumi.session');
});

describe('API interceptor', () => {
  it('attaches Bearer to gateway calls and tracks concurrent loading', () => {
    const http = TestBed.inject(HttpClient);
    const transport = TestBed.inject(HttpTestingController);
    const loading = TestBed.inject(LoadingService);

    http.get('/api/v1/buildings').subscribe();
    http.get('/api/v1/alerts').subscribe();
    expect(loading.busy()).toBe(true);
    const buildings = transport.expectOne('/api/v1/buildings');
    expect(buildings.request.headers.get('Authorization')).toBe('Bearer test-session');
    buildings.flush([]);
    expect(loading.busy()).toBe(true);
    transport.expectOne('/api/v1/alerts').flush([]);
    expect(loading.busy()).toBe(false);
  });

  it('clears an unauthorized session and keeps the return route', () => {
    TestBed.inject(HttpClient).get('/api/v1/buildings').subscribe(subscription);
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/buildings')
      .flush({ detail: 'Backend detail' }, { status: 401, statusText: 'Unauthorized' });
    expect(TestBed.inject(SessionStore).current()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/building/one' },
      state: { sessionClosed: true },
      replaceUrl: true,
    });
  });

  it('offers a retry on gateway session verification failure without clearing the session', () => {
    TestBed.inject(HttpClient).get('/api/v1/buildings').subscribe(subscription);
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/buildings')
      .flush(
        { detail: 'The session cannot be checked right now. Try again in a moment.' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    expect(TestBed.inject(SessionStore).current()?.token).toBe('test-session');
    expect(router.navigate).not.toHaveBeenCalled();
    expect(notifications.show).toHaveBeenCalledWith(
      'errors.unavailable',
      undefined,
      expect.objectContaining({ label: 'common.retry' }),
    );
  });

  it('keeps the session on 403 and navigates to the restricted page', () => {
    TestBed.inject(HttpClient).get('/api/v1/buildings').subscribe(subscription);
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/buildings')
      .flush({ detail: 'Backend detail' }, { status: 403, statusText: 'Forbidden' });
    expect(TestBed.inject(SessionStore).current()).not.toBeNull();
    expect(notifications.show).toHaveBeenCalledWith('errors.forbidden');
    expect(router.navigate).toHaveBeenCalledWith(['/403']);
  });

  it('leaves public authentication errors for the form and excludes external URLs', () => {
    const http = TestBed.inject(HttpClient);
    const transport = TestBed.inject(HttpTestingController);
    http.post('/api/v1/authentication/sign-in', {}).subscribe(subscription);
    const auth = transport.expectOne('/api/v1/authentication/sign-in');
    expect(auth.request.headers.has('Authorization')).toBe(false);
    auth.flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(router.navigate).not.toHaveBeenCalled();

    http.get('https://example.test/resource').subscribe();
    const external = transport.expectOne('https://example.test/resource');
    expect(external.request.headers.has('Authorization')).toBe(false);
    external.flush({});
  });
});
