import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { endpoint } from '../../../core/http/gateway';
import { BillingGateway } from '../application/billing-gateway';
import { Payment, Plan, PlanCode, Subscription } from '../domain/billing';
import { assemblePayment, assemblePlan, assembleSubscription } from './billing-assembler';
import { BillingAccess } from './billing-access';

@Injectable({ providedIn: 'root' })
export class HttpBillingGateway extends BillingGateway {
  private readonly http = inject(HttpClient);
  private readonly access = inject(BillingAccess);

  override plans() {
    return this.http
      .get<Plan[]>(endpoint('/subscriptions/plans'))
      .pipe(map((rows) => rows.map(assemblePlan)));
  }

  override current(buildingId: string) {
    return this.access
      .request(buildingId, (context) =>
        this.http.get<Subscription[]>(endpoint('/subscriptions'), {
          params: { buildingId },
          context,
        }),
      )
      .pipe(
        map((history) => {
          const subscriptions = history.filter((item) => item.buildingId === buildingId);
          const current =
            subscriptions.find(
              ({ status }) => status === 'ACTIVE' || status === 'PENDING_PAYMENT',
            ) ?? subscriptions[0];
          return current ? assembleSubscription(current) : null;
        }),
      );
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
      .pipe(map(assembleSubscription));
  }

  override payments(id: string, buildingId: string) {
    return this.access
      .request(buildingId, (context) =>
        this.http.get<Payment[]>(this.path(id) + '/payments', { context }),
      )
      .pipe(map((rows) => rows.map(assemblePayment)));
  }

  private path(id: string): string {
    return endpoint('/subscriptions/') + encodeURIComponent(id);
  }
}
