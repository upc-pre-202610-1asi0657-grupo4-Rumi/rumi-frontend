import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthFacade } from '../../iam/application/auth-facade';
import { HttpPaymentGateway } from './http-payment-gateway';
import { Payment, Subscription } from '../domain/billing';

const checkoutPath = '/api/v1/subscriptions/subscription-1/checkout';
const subscription: Subscription = {
  id: 'subscription-1',
  buildingId: 'building-1',
  plan: { id: 'plan-1', code: 'ANNUAL', price: 1990, currency: 'PEN', sensorLimit: 10 },
  status: 'PENDING_PAYMENT',
  startsAt: null,
  expiresAt: null,
};
const payment: Payment = {
  id: 'attempt-1',
  subscriptionId: subscription.id,
  amount: 1990,
  currency: 'PEN',
  status: 'APPROVED',
  provider: 'MERCADOPAGO',
  providerPaymentId: '123456789',
  paymentMethod: 'master',
  paidAt: '2026-11-29T15:05:00Z',
};

beforeEach(() =>
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: AuthFacade, useValue: {} },
    ],
  }),
);
afterEach(() => TestBed.inject(HttpTestingController).verify());

describe('Mercado Pago HTTP adapter', () => {
  it.each([200, 201])('opens a checkout using a bodyless POST (%i)', async (status) => {
    const checkout = {
      checkoutId: '5c8e1d2a-3b4f-4a6c-9d7e-0f1a2b3c4d5e',
      checkoutUrl: 'https://sandbox.mercadopago.com.pe/checkout/v1/redirect?pref_id=123456789-abcd',
      amount: 1990,
      currency: 'PEN',
      expiresAt: '2026-11-29T15:30:00Z',
    };
    const pending = firstValueFrom(
      TestBed.inject(HttpPaymentGateway).checkout(subscription.id, subscription.buildingId),
    );
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'POST',
      url: checkoutPath,
    });
    expect(request.request.body).toBeNull();
    expect(request.request.headers.has('X-Building-Id')).toBe(false);
    request.flush(checkout, { status, statusText: 'OK' });
    expect(await pending).toEqual(checkout);
  });

  it.each(['APPROVED', 'PENDING', 'REJECTED'] as const)(
    'uses the provider-confirmed state %s',
    async (status) => {
      const result = {
        status,
        payment: status === 'PENDING' ? null : { ...payment, status },
        subscription:
          status === 'APPROVED'
            ? { ...subscription, status: 'ACTIVE', expiresAt: '2027-11-29T15:05:00Z' }
            : subscription,
      };
      const pending = firstValueFrom(
        TestBed.inject(HttpPaymentGateway).confirm(
          subscription.id,
          payment.providerPaymentId,
          subscription.buildingId,
        ),
      );
      const request = TestBed.inject(HttpTestingController).expectOne({
        method: 'POST',
        url: checkoutPath + '/confirm',
      });
      expect(request.request.body).toEqual({ paymentId: payment.providerPaymentId });
      request.flush(result, { status: status === 'PENDING' ? 202 : 200, statusText: 'OK' });
      expect(await pending).toEqual(result);
    },
  );
});
