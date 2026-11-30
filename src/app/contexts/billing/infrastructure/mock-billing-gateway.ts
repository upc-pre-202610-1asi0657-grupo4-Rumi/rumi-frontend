import { Injectable, inject } from '@angular/core';
import { defer, delay, forkJoin, map, of } from 'rxjs';
import { DemoRecords } from '../../../core/config/demo-records';
import { gatewayError } from '../../../core/http/gateway';
import { BillingGateway, PaymentGateway } from '../application/billing-gateway';
import { SubscriptionChanges } from '../application/subscription-changes';
import { Payment, PeriodEndChange, Plan, PlanCode, Subscription } from '../domain/billing';

const plans: Plan[] = [
  { id: 'monthly', code: 'MONTHLY', price: 199, currency: 'PEN', sensorLimit: 10 },
  { id: 'annual', code: 'ANNUAL', price: 1990, currency: 'PEN', sensorLimit: 10 },
];
const sample: Subscription = {
  id: 'demo-annual',
  buildingId: '71fb9c9a-8a11-44b9-9a21-c6b8af31dde7',
  plan: plans[1],
  status: 'ACTIVE',
  startsAt: '2026-11-01T10:00:00Z',
  expiresAt: '2027-11-01T10:00:00Z',
};
const samplePayment: Payment = {
  id: 'demo-payment',
  subscriptionId: sample.id,
  amount: 1990,
  currency: 'PEN',
  status: 'APPROVED',
  provider: 'FAKE',
  providerPaymentId: 'demo-payment',
  paymentMethod: 'fake',
  paidAt: '2026-11-01T10:00:00Z',
};

@Injectable({ providedIn: 'root' })
export class MockBillingGateway extends BillingGateway implements SubscriptionChanges {
  private readonly records = inject(DemoRecords);

  override plans() {
    return of(plans).pipe(delay(140));
  }

  override current(buildingId: string) {
    return defer(() =>
      of(this.subscriptions().find((item) => item.buildingId === buildingId) ?? null),
    ).pipe(delay(140));
  }

  override choose(buildingId: string, planCode: PlanCode) {
    return defer(() => {
      const plan = plans.find((item) => item.code === planCode);
      if (!plan) throw gatewayError(404);
      const subscriptions = this.subscriptions();
      if (
        subscriptions.some(
          (item) =>
            item.buildingId === buildingId &&
            (item.status === 'ACTIVE' || item.status === 'PENDING_PAYMENT'),
        )
      )
        throw gatewayError(409);
      const subscription: Subscription = {
        id: crypto.randomUUID(),
        buildingId,
        plan,
        status: 'PENDING_PAYMENT',
        startsAt: null,
        expiresAt: null,
      };
      this.records.write('subscriptions', [
        ...subscriptions.filter((item) => item.buildingId !== buildingId),
        subscription,
      ]);
      return of(subscription);
    });
  }

  override payments(subscriptionId: string) {
    return defer(() => of(this.history().filter((item) => item.subscriptionId === subscriptionId)));
  }

  schedule(subscriptionId: string, buildingId: string, change: PeriodEndChange) {
    return defer(() => {
      const subscriptions = this.subscriptions();
      const current = subscriptions.find(
        (item) => item.id === subscriptionId && item.buildingId === buildingId,
      );
      if (!current) throw gatewayError(404);
      if (
        current.status !== 'ACTIVE' ||
        !current.expiresAt ||
        current.periodEndChange?.kind === 'CANCEL'
      ) {
        throw gatewayError(409);
      }
      if (
        change.kind === 'CHANGE_PLAN' &&
        (change.planCode === current.plan.code ||
          !plans.some((plan) => plan.code === change.planCode))
      )
        throw gatewayError(400);
      const updated = { ...current, periodEndChange: change };
      this.records.write(
        'subscriptions',
        subscriptions.map((item) => (item.id === current.id ? updated : item)),
      );
      return of(updated);
    });
  }

  confirmDemoPayment(subscriptionId: string) {
    const subscriptions = this.subscriptions();
    const subscription = subscriptions.find((item) => item.id === subscriptionId);
    if (
      !subscription ||
      subscription.periodEndChange ||
      (subscription.status !== 'PENDING_PAYMENT' && subscription.status !== 'ACTIVE')
    ) {
      throw gatewayError(409);
    }
    const started = new Date();
    const previousExpiry = Date.parse(subscription.expiresAt ?? '') || 0;
    const expiry = new Date(Math.max(started.getTime(), previousExpiry));
    expiry.setUTCMonth(expiry.getUTCMonth() + (subscription.plan.code === 'ANNUAL' ? 12 : 1));
    const payment: Payment = {
      id: crypto.randomUUID(),
      subscriptionId,
      amount: subscription.plan.price,
      currency: subscription.plan.currency,
      status: 'APPROVED',
      provider: 'FAKE',
      providerPaymentId: 'demo-' + crypto.randomUUID(),
      paymentMethod: 'fake',
      paidAt: started.toISOString(),
    };
    this.records.write('payments', [...this.history(), payment]);
    this.records.write(
      'subscriptions',
      subscriptions.map((item) =>
        item.id === subscriptionId
          ? {
              ...item,
              status: 'ACTIVE',
              startsAt: item.startsAt ?? started.toISOString(),
              expiresAt: expiry.toISOString(),
            }
          : item,
      ),
    );
    return payment;
  }

  private subscriptions(): Subscription[] {
    return this.records.read('subscriptions', [sample]).map((subscription): Subscription => {
      if (
        subscription.status !== 'ACTIVE' ||
        !subscription.expiresAt ||
        Date.parse(subscription.expiresAt) > Date.now()
      ) {
        return subscription;
      }
      return {
        ...subscription,
        status: subscription.periodEndChange?.kind === 'CANCEL' ? 'CANCELLED' : 'EXPIRED',
      };
    });
  }

  private history(): Payment[] {
    return this.records.read('payments', [samplePayment]).map((payment) => ({
      ...payment,
      provider: payment.provider ?? 'FAKE',
      providerPaymentId: payment.providerPaymentId ?? payment.id,
      paymentMethod: payment.paymentMethod ?? null,
    }));
  }
}

@Injectable({ providedIn: 'root' })
export class MockPaymentGateway extends PaymentGateway {
  private readonly billing = inject(MockBillingGateway);
  readonly mode = 'demo';

  override checkout(subscriptionId: string, buildingId: string) {
    return defer(() => {
      const payment = this.billing.confirmDemoPayment(subscriptionId);
      return of({
        checkoutId: payment.id,
        checkoutUrl:
          'building/' +
          encodeURIComponent(buildingId) +
          '/billing/result?payment_id=' +
          encodeURIComponent(payment.providerPaymentId),
        amount: payment.amount,
        currency: payment.currency,
        expiresAt: new Date(Date.now() + 1800000).toISOString(),
      });
    });
  }

  override confirm(subscriptionId: string, paymentId: string, buildingId: string) {
    return forkJoin({
      subscription: this.billing.current(buildingId),
      payments: this.billing.payments(subscriptionId),
    }).pipe(
      map(({ subscription, payments }) => {
        if (!subscription || subscription.id !== subscriptionId) throw gatewayError(404);
        const payment = payments.find((item) => item.providerPaymentId === paymentId);
        if (!payment) throw gatewayError(422);
        return { status: payment.status, payment, subscription };
      }),
    );
  }
}
