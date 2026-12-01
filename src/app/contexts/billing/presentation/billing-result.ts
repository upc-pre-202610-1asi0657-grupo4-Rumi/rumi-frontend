import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { map, of, switchMap } from 'rxjs';
import { routeBuildingId } from '../../../core/http/building-route';
import { gatewayError } from '../../../core/http/gateway';
import { actionState, loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { BillingGateway, PaymentGateway } from '../application/billing-gateway';
import { paymentReference } from '../application/payment-reference';
import { CheckoutActions, paymentFailure } from './checkout-actions';

@Component({
  selector: 'rumi-billing-result',
  imports: [DataState, LimaTime, MatButtonModule, RouterLink, TranslatePipe],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <h1>{{ 'billing.result' | translate }}</h1>
      </header>
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
      @if (data.state(); as state) {
        @if (state.status === 'ready') {
          <section class="surface-card">
            @if (state.data.status; as status) {
              <p class="status-note" role="status">
                {{ 'billing.resultStatus.' + status | translate }}
              </p>
            }
            @if (state.data.subscription; as subscription) {
              <h2>{{ 'billing.plan.' + subscription.plan.code | translate }}</h2>
              <p>
                <span class="badge">{{ 'billing.status.' + subscription.status | translate }}</span>
              </p>
              @if (subscription.expiresAt; as expires) {
                <p>{{ 'billing.expires' | translate }} <rumi-lima-time [value]="expires" /></p>
              }
              <div class="row-actions">
                @if (state.data.status === 'PENDING') {
                  <button mat-flat-button type="button" (click)="data.reload()">
                    {{ 'billing.verifyAgain' | translate }}
                  </button>
                } @else if (
                  state.data.status === 'REJECTED' ||
                  (!state.data.status &&
                    !subscription.periodEndChange &&
                    (subscription.status === 'ACTIVE' || subscription.status === 'PENDING_PAYMENT'))
                ) {
                  <button
                    mat-flat-button
                    type="button"
                    [disabled]="task.running()"
                    (click)="startCheckout(subscription.id)"
                  >
                    {{
                      (state.data.status === 'REJECTED'
                        ? 'billing.retryPayment'
                        : 'billing.anotherPayment'
                      ) | translate
                    }}
                  </button>
                }
              </div>
            } @else {
              <p>{{ 'billing.noSubscription' | translate }}</p>
            }
            @if (task.failure()) {
              <p role="alert" class="inline-feedback">{{ task.failure() | translate }}</p>
            }
          </section>
        }
      }
      <div class="row-actions">
        <a mat-stroked-button [routerLink]="['/building', id(), 'billing']">{{
          'billing.refreshPlan' | translate
        }}</a>
      </div>
    </section>
  `,
})
export class BillingResult {
  private readonly billing = inject(BillingGateway);
  private readonly payment = inject(PaymentGateway);
  private readonly checkout = inject(CheckoutActions);
  private readonly route = inject(ActivatedRoute);
  protected readonly id = routeBuildingId();
  protected readonly task = actionState();
  private readonly references = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.getAll('payment_id'))),
    {
      initialValue: this.route.snapshot.queryParamMap.getAll('payment_id'),
      equal: (previous, current) =>
        previous.length === current.length && previous.every((id, index) => id === current[index]),
    },
  );
  private readonly query = computed(() => ({ id: this.id(), references: this.references() }));

  protected readonly data = loadResource(
    this.query,
    ({ id, references }) => {
      const paymentId = paymentReference(references);
      return this.billing.current(id).pipe(
        switchMap((subscription) => {
          if (!paymentId) return of({ subscription, status: null });
          if (!subscription) throw gatewayError(404);
          return this.payment
            .confirm(subscription.id, paymentId, id)
            .pipe(map(({ status, subscription }) => ({ status, subscription })));
        }),
      );
    },
    paymentFailure,
  );

  protected startCheckout(subscriptionId: string): void {
    this.checkout.confirm().subscribe(() =>
      this.task.run(
        () => this.checkout.prepare(this.id(), subscriptionId),
        (url) => this.checkout.open(url),
        paymentFailure,
      ),
    );
  }
}
