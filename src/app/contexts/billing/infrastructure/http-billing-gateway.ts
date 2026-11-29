import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, map, of, tap, throwError } from 'rxjs';
import { SessionStore } from '../../../core/auth/session-store';
import { endpoint } from '../../../core/http/gateway';
import { BillingGateway } from '../application/billing-gateway';
import { Payment, Plan, PlanCode, Subscription } from '../domain/billing';
import { assemblePayment, assemblePlan, assembleSubscription } from './billing-assembler';
import { BillingAccess } from './billing-access';

@Injectable({ providedIn: 'root' })
export class HttpBillingGateway extends BillingGateway {
  private readonly http = inject(HttpClient);
  private readonly access = inject(BillingAccess);
  private readonly sessions = inject(SessionStore);
  private readonly known = new Map<string, string>();

  override plans() {
    return this.http
      .get<Plan[]>(endpoint('/subscriptions/plans'))
      .pipe(map((rows) => rows.map(assemblePlan)));
  }

  override current(buildingId: string) {
    const id = this.readRef(buildingId);
    return id
      ? this.access
          .request(buildingId, (context) => this.http.get<Subscription>(this.path(id), { context }))
          .pipe(
            map(assembleSubscription),
            catchError((error: unknown) =>
              error instanceof HttpErrorResponse && error.status === 404
                ? of(null)
                : throwError(() => error),
            ),
          )
      : of(null);
  }

  override choose(buildingId: string, planCode: PlanCode) {
    return this.access
      .request(buildingId, (context) =>
        this.http.post<Subscription>(
          endpoint('/subscriptions'),
          { buildingId, planCode },
          { context },
        ),
      )
      .pipe(
        map(assembleSubscription),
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

  override payments(id: string, buildingId: string) {
    return this.access
      .request(buildingId, (context) =>
        this.http.get<Payment[]>(this.path(id) + '/payments', { context }),
      )
      .pipe(map((rows) => rows.map(assemblePayment)));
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
