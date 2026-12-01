import { Observable } from 'rxjs';
import {
  Checkout,
  Payment,
  PaymentConfirmation,
  Plan,
  PlanCode,
  Subscription,
} from '../domain/billing';

export abstract class BillingGateway {
  abstract plans(): Observable<Plan[]>;
  abstract current(buildingId: string): Observable<Subscription | null>;
  abstract choose(buildingId: string, planCode: PlanCode): Observable<Subscription>;
  abstract payments(subscriptionId: string, buildingId: string): Observable<Payment[]>;
}

export abstract class PaymentGateway {
  abstract readonly mode: 'demo' | 'external';
  abstract checkout(subscriptionId: string, buildingId: string): Observable<Checkout>;
  abstract confirm(
    subscriptionId: string,
    paymentId: string,
    buildingId: string,
  ): Observable<PaymentConfirmation>;
}
