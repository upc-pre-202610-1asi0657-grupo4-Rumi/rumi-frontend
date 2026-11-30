import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MockBillingGateway } from './mock-billing-gateway';

const buildingId = '71fb9c9a-8a11-44b9-9a21-c6b8af31dde7';
const expiry = '2027-11-01T10:00:00Z';

beforeEach(() => {
  vi.setSystemTime(new Date('2026-11-29T12:00:00Z'));
  localStorage.removeItem('rumi.demo.subscriptions');
});

afterEach(() => {
  vi.useRealTimers();
  localStorage.removeItem('rumi.demo.subscriptions');
});

describe('subscription period end', () => {
  it('keeps the paid plan active until it expires after cancellation', async () => {
    const billing = TestBed.inject(MockBillingGateway);
    const result = await firstValueFrom(
      billing.schedule('demo-annual', buildingId, { kind: 'CANCEL' }),
    );
    expect(result).toMatchObject({
      status: 'ACTIVE',
      expiresAt: expiry,
      periodEndChange: { kind: 'CANCEL' },
    });
    expect(() => billing.confirmDemoPayment(result.id)).toThrow();

    vi.setSystemTime(new Date(expiry));
    expect(await firstValueFrom(billing.current(buildingId))).toMatchObject({
      status: 'CANCELLED',
    });
  });

  it('retains the old plan during the paid period and starts the new plan as pending payment', async () => {
    const billing = TestBed.inject(MockBillingGateway);
    const changed = await firstValueFrom(
      billing.schedule('demo-annual', buildingId, { kind: 'CHANGE_PLAN', planCode: 'MONTHLY' }),
    );
    expect(changed).toMatchObject({
      plan: { code: 'ANNUAL' },
      expiresAt: expiry,
      status: 'ACTIVE',
    });

    vi.setSystemTime(new Date(expiry));
    const due = await firstValueFrom(billing.current(buildingId));
    expect(due).toMatchObject({ status: 'EXPIRED', periodEndChange: { planCode: 'MONTHLY' } });
    expect(await firstValueFrom(billing.choose(buildingId, 'MONTHLY'))).toMatchObject({
      plan: { code: 'MONTHLY' },
      status: 'PENDING_PAYMENT',
    });
  });
});
