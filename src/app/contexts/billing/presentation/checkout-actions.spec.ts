import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { paymentReference } from '../application/payment-reference';
import { checkoutDestination, paymentFailure } from './checkout-actions';

describe('checkout links', () => {
  it('accepts the Mercado Pago sandbox and same-origin result for this building', () => {
    const sandbox = 'https://sandbox.mercadopago.com.pe/checkout/v1/redirect?pref_id=sample';
    expect(checkoutDestination(sandbox, 'http://localhost:4200/', 'building-1').href).toBe(sandbox);
    expect(
      checkoutDestination(
        'building/building-1/billing/result?payment_id=123',
        'http://localhost:4200/',
        'building-1',
      ).origin,
    ).toBe('http://localhost:4200');
  });

  it.each([
    'https://mercadopago.com.pe.example.test',
    'http://www.mercadopago.com.pe',
    'http://localhost:4200/building/other/billing/result',
  ])('rejects a checkout to %s', (link) =>
    expect(() => checkoutDestination(link, 'http://localhost:4200/', 'building-1')).toThrow(),
  );

  it('reads a payment reference only from its own parameter values', () => {
    expect(paymentReference(['123456789'])).toBe('123456789');
    expect(paymentReference(['null'])).toBeNull();
    expect(paymentReference([])).toBeNull();
    expect(() => paymentReference(['123', '456'])).toThrow();
  });

  it.each([
    [404, 'billing.subscriptionNotFound'],
    [409, 'billing.paymentMismatch'],
    [422, 'billing.unknownPayment'],
    [503, 'errors.unavailable'],
  ])('provides translated copy for HTTP %i', (status, key) =>
    expect(paymentFailure(new HttpErrorResponse({ status }))).toBe(key),
  );
});
