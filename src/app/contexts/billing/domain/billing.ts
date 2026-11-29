export type PlanCode = 'MONTHLY' | 'ANNUAL';
export interface Plan {
  id: string;
  code: PlanCode;
  price: number;
  currency: string;
  sensorLimit: number;
}
export type PeriodEndChange = { kind: 'CANCEL' } | { kind: 'CHANGE_PLAN'; planCode: PlanCode };

export interface Subscription {
  id: string;
  buildingId: string;
  plan: Plan;
  status: 'PENDING_PAYMENT' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  startsAt: string | null;
  expiresAt: string | null;
  periodEndChange?: PeriodEndChange;
}
export interface Payment {
  id: string;
  subscriptionId: string;
  amount: number;
  currency: string;
  status: 'APPROVED' | 'REJECTED';
  provider: 'MERCADOPAGO' | 'FAKE';
  providerPaymentId: string;
  paymentMethod: string | null;
  paidAt: string;
}

export interface Checkout {
  checkoutId: string;
  checkoutUrl: string;
  amount: number;
  currency: string;
  expiresAt: string;
}

export interface PaymentConfirmation {
  status: 'APPROVED' | 'REJECTED' | 'PENDING';
  payment: Payment | null;
  subscription: Subscription;
}
