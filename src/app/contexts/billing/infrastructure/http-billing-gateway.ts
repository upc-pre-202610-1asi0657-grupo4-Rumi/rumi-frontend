import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, of, tap, throwError } from 'rxjs';
import { SessionStore } from '../../../core/auth/session-store';
import { endpoint, gatewayError } from '../../../core/http/gateway';
import { BillingGateway, PaymentGateway } from '../application/billing-gateway';
import { Payment, Plan, PlanCode, Subscription } from '../domain/billing';

@Injectable({ providedIn: 'root' })
export class HttpBillingGateway extends BillingGateway {
  private readonly http = inject(HttpClient);
  private readonly sessions = inject(SessionStore);
  private readonly known = new Map<string, string>();

  override plans() {
    return this.http.get<Plan[]>(endpoint('/subscriptions/plans'));
  }

  override current(buildingId: string) {
    const id = this.readRef(buildingId);
    return id
      ? this.http
          .get<Subscription>(this.path(id))
          .pipe(
            catchError((error: unknown) =>
              error instanceof HttpErrorResponse && error.status === 404
                ? of(null)
                : throwError(() => error),
            ),
          )
      : of(null);
  }

  override choose(buildingId: string, planCode: PlanCode) {
    return this.http.post<Subscription>(endpoint('/subscriptions'), { buildingId, planCode }).pipe(
      tap((subscription) => {
        const key = this.key(buildingId);
        this.known.set(key, subscription.id);
        try {
          sessionStorage.setItem(key, subscription.id);
        } catch {
          // This tab still knows the subscription in memory.
        }
      }),
    );
  }

  override payments(id: string) {
    return this.http.get<Payment[]>(this.path(id) + '/payments');
  }

  private key(buildingId: string): string {
    return 'rumi.subscription.' + this.sessions.current()?.userId + '.' + buildingId;
  }

  private readRef(buildingId: string): string | null {
    const key = this.key(buildingId);
    try {
      return this.known.get(key) ?? sessionStorage.getItem(key);
    } catch {
      return this.known.get(key) ?? null;
    }
  }

  private path(id: string): string {
    return endpoint('/subscriptions/') + encodeURIComponent(id);
  }
}

@Injectable({ providedIn: 'root' })
export class PendingPaymentGateway extends PaymentGateway {
  readonly mode = 'pending';

  override checkout() {
    return throwError(() => gatewayError(501));
  }
}
