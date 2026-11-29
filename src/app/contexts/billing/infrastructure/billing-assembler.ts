import { Payment, Plan, Subscription } from '../domain/billing';

export function assemblePlan(dto: Plan): Plan {
  const { id, code, price, currency, sensorLimit } = dto;
  return { id, code, price, currency, sensorLimit };
}

export function assembleSubscription(dto: Subscription): Subscription {
  const { id, buildingId, plan, status, startsAt, expiresAt } = dto;
  return { id, buildingId, plan: assemblePlan(plan), status, startsAt, expiresAt };
}

export function assemblePayment(dto: Payment): Payment {
  const {
    id,
    subscriptionId,
    amount,
    currency,
    status,
    paidAt,
    provider,
    providerPaymentId,
    paymentMethod,
  } = dto;
  return {
    id,
    subscriptionId,
    amount,
    currency,
    status,
    paidAt,
    provider,
    providerPaymentId,
    paymentMethod,
  };
}
