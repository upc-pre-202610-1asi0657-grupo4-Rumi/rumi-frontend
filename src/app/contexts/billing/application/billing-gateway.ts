import { Observable } from 'rxjs';
import { Payment, Plan, PlanCode, Subscription } from '../domain/billing';

export abstract class BillingGateway {
  abstract plans(): Observable<Plan[]>;
  abstract current(buildingId: string): Observable<Subscription | null>;
  abstract choose(buildingId: string, planCode: PlanCode): Observable<Subscription>;
  abstract payments(subscriptionId: string): Observable<Payment[]>;
}

export abstract class PaymentGateway {
  abstract readonly mode: 'demo' | 'external' | 'pending';
  abstract checkout(
    subscriptionId: string,
    buildingId: string,
  ): Observable<{ checkoutUrl: string }>;
}
