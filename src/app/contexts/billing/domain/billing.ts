export type PlanCode = 'MONTHLY' | 'ANNUAL';
export interface Plan {
  id: string;
  code: PlanCode;
  price: number;
  currency: string;
  sensorLimit: number;
}
export interface Subscription {
  id: string;
  buildingId: string;
  plan: Plan;
  status: 'PENDING_PAYMENT' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  startsAt: string | null;
  expiresAt: string | null;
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
