import { describe, expect, it } from 'vitest';
import { assemblePayment, assemblePlan, assembleSubscription } from './billing-assembler';

// Example responses from the service’s develop OpenAPI document.
describe('billing response assemblers', () => {
  it('maps the annual plan price in PEN', () => {
    const data = (
      [
        {
          id: '0b5c0f3e-4c5a-4f0e-9a51-2a6f2f7b1001',
          code: 'MONTHLY',
          name: 'Plan mensual',
          billingCycle: 'MONTHLY',
          price: 199,
          currency: 'PEN',
          sensorLimit: 10,
        },
        {
          id: '0b5c0f3e-4c5a-4f0e-9a51-2a6f2f7b1002',
          code: 'ANNUAL',
          name: 'Plan anual',
          billingCycle: 'ANNUAL',
          price: 1990,
          currency: 'PEN',
          sensorLimit: 10,
        },
      ] as const
    )[1];
    const result = assemblePlan(data);
    expect(result).toMatchObject({ code: 'ANNUAL', price: 1990, currency: 'PEN', sensorLimit: 10 });
  });

  it('maps the subscription by building and its pending status', () => {
    const data = {
      id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
      buildingId: '3f1a2b3c-4d5e-4f60-8a7b-9c0d1e2f3a4b',
      plan: {
        id: '0b5c0f3e-4c5a-4f0e-9a51-2a6f2f7b1001',
        code: 'MONTHLY',
        name: 'Plan mensual',
        billingCycle: 'MONTHLY',
        price: 199,
        currency: 'PEN',
        sensorLimit: 10,
      },
      status: 'PENDING_PAYMENT',
      startsAt: null,
      expiresAt: null,
      createdAt: '2026-11-21T15:00:00Z',
    } as const;
    const result = assembleSubscription(data);
    expect(result).toMatchObject({
      buildingId: data.buildingId,
      status: 'PENDING_PAYMENT',
      startsAt: null,
    });
  });

  it('maps the payment provider and method', () => {
    const data = (
      [
        {
          id: '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
          subscriptionId: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
          amount: 199,
          currency: 'PEN',
          status: 'APPROVED',
          provider: 'MERCADOPAGO',
          providerPaymentId: '1325438765',
          paymentMethod: 'visa',
          paidAt: '2026-11-21T15:05:00Z',
        },
      ] as const
    )[0];
    const result = assemblePayment(data);
    expect(result.paidAt).toBe(data.paidAt);
    expect(result).toMatchObject({
      provider: 'MERCADOPAGO',
      providerPaymentId: '1325438765',
      paymentMethod: 'visa',
    });
  });
});
