import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthFacade } from '../../iam/application/auth-facade';
import { Subscription } from '../domain/billing';
import { HttpBillingGateway } from './http-billing-gateway';

const route = '/api/v1/subscriptions?buildingId=building';
const subscription: Subscription = {
  id: 'subscription',
  buildingId: 'building',
  status: 'PENDING_PAYMENT',
  startsAt: null,
  expiresAt: null,
  plan: { id: 'annual', code: 'ANNUAL', price: 1990, currency: 'PEN', sensorLimit: 10 },
};
let http: HttpTestingController;
let billing: HttpBillingGateway;

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: AuthFacade, useValue: {} },
    ],
  });
  http = TestBed.inject(HttpTestingController);
  billing = TestBed.inject(HttpBillingGateway);
});

afterEach(() => http.verify());

describe('billing lookup by building', () => {
  it('gets the open subscription from the server without a saved checkout reference', async () => {
    const result = firstValueFrom(billing.current('building'));
    http
      .expectOne({ method: 'GET', url: route })
      .flush([
        { ...subscription, id: 'old', status: 'EXPIRED' },
        { ...subscription, id: 'unrelated', buildingId: 'other' },
        subscription,
      ]);
    expect(await result).toEqual(subscription);
  });

  it('keeps the most recent terminal subscription for payment history', async () => {
    const result = firstValueFrom(billing.current('building'));
    http.expectOne(route).flush([
      { ...subscription, id: 'latest', status: 'EXPIRED' },
      { ...subscription, id: 'older', status: 'CANCELLED' },
    ]);
    expect(await result).toMatchObject({ id: 'latest', status: 'EXPIRED' });
  });

  it('distinguishes an empty history from forbidden access', async () => {
    const empty = firstValueFrom(billing.current('building'));
    http.expectOne(route).flush([]);
    expect(await empty).toBeNull();

    const forbidden = firstValueFrom(billing.current('building'));
    http.expectOne(route).flush(null, { status: 403, statusText: 'Forbidden' });
    await expect(forbidden).rejects.toMatchObject({ status: 403 });
  });
});
