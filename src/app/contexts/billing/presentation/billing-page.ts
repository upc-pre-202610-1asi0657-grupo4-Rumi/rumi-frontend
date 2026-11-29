import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { routeBuildingId } from '../../../core/http/building-route';
import { errorKey } from '../../../core/http/error-copy';
import { actionState, loadResource } from '../../../core/http/resource';
import { Languages } from '../../../core/i18n/language';
import { DataState } from '../../../shared/presentation/data-state';
import { confirmDecision } from '../../../shared/presentation/decision-dialog';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { BillingGateway, PaymentGateway } from '../application/billing-gateway';
import { planFromParam } from '../application/plan-onboarding';
import { PlanCode, Subscription } from '../domain/billing';

@Component({
  selector: 'rumi-billing-page',
  imports: [CurrencyPipe, DataState, LimaTime, MatButtonModule, TranslatePipe],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <h1>{{ 'billing.title' | translate }}</h1>
        <p>{{ 'billing.description' | translate }}</p>
      </header>
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
      @if (task.failure()) {
        <p role="alert" class="inline-feedback">{{ task.failure() | translate }}</p>
      }
      @if (data.state(); as state) {
        @if (state.status === 'ready') {
          <div class="portal-grid">
            @for (plan of state.data.plans; track plan.id) {
              <article
                class="surface-card"
                [class.featured-plan]="plan.code === 'ANNUAL'"
                [class.selected-plan]="plan.code === preferredPlan()"
              >
                <h2>{{ 'billing.plan.' + plan.code | translate }}</h2>
                @if (plan.code === preferredPlan()) {
                  <span class="badge" role="status">{{ 'billing.selectedPlan' | translate }}</span>
                }
                @if (plan.code === 'ANNUAL') {
                  <span class="badge">{{ 'billing.featured' | translate }}</span>
                }
                <strong class="portal-price">{{
                  plan.price | currency: plan.currency : 'symbol' : '1.0-2' : language.locale()
                }}</strong>
                <p>{{ 'billing.sensorLimit' | translate: { limit: plan.sensorLimit } }}</p>
                @if (canChoose(state.data.subscription)) {
                  <button
                    mat-stroked-button
                    type="button"
                    [disabled]="task.running()"
                    (click)="choose(plan.code)"
                  >
                    {{ 'billing.choose' | translate }}
                  </button>
                }
              </article>
            }
          </div>
          <section class="surface-card">
            <h2>{{ 'billing.current' | translate }}</h2>
            @if (state.data.subscription; as subscription) {
              <p>
                {{ 'billing.plan.' + subscription.plan.code | translate }} ·
                <span class="badge">{{ 'billing.status.' + subscription.status | translate }}</span>
              </p>
              @if (subscription.expiresAt; as expires) {
                <p>{{ 'billing.expires' | translate }} <rumi-lima-time [value]="expires" /></p>
              }
              @if (subscription.status === 'PENDING_PAYMENT') {
                @if (payment.mode !== 'pending') {
                  <div class="row-actions">
                    <button
                      mat-flat-button
                      type="button"
                      [disabled]="task.running()"
                      (click)="checkout(subscription.id)"
                    >
                      {{ checkoutTitle | translate }}
                    </button>
                  </div>
                } @else {
                  <p class="muted">{{ 'billing.paymentPending' | translate }}</p>
                }
              }
            } @else {
              <p>{{ 'billing.noSubscription' | translate }}</p>
            }
          </section>
          <section class="surface-card">
            <h2>{{ 'billing.history' | translate }}</h2>
            @if (state.data.payments.length === 0) {
              <p>{{ 'billing.noPayments' | translate }}</p>
            }
            <ul class="data-list">
              @for (item of state.data.payments; track item.id) {
                <li class="stack">
                  <strong
                    >{{
                      item.amount | currency: item.currency : 'symbol' : '1.0-2' : language.locale()
                    }}
                    · {{ 'billing.status.' + item.status | translate }}</strong
                  >
                  <rumi-lima-time [value]="item.paidAt" />
                  <details>
                    <summary>{{ 'billing.receipt' | translate }}</summary>
                    <p>{{ 'billing.reference' | translate }} {{ item.id }}</p>
                  </details>
                </li>
              }
            </ul>
          </section>
        }
      }
    </section>
  `,
})
export class BillingPage {
  private readonly api = inject(BillingGateway);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  protected readonly language = inject(Languages);
  protected readonly payment = inject(PaymentGateway);
  protected readonly checkoutTitle =
    this.payment.mode === 'demo' ? 'billing.demoCheckout' : 'billing.checkout';
  protected readonly id = routeBuildingId();
  protected readonly preferredPlan = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((params) => planFromParam(params.get('plan')))),
    { initialValue: null },
  );
  protected readonly task = actionState();
  protected readonly data = loadResource(this.id, (id) =>
    forkJoin({
      plans: this.api.plans(),
      subscription: this.api.current(id),
    }).pipe(
      switchMap((current) =>
        (current.subscription ? this.api.payments(current.subscription.id) : of([])).pipe(
          map((payments) => ({ ...current, payments })),
        ),
      ),
    ),
  );

  protected canChoose(subscription: Subscription | null): boolean {
    return (
      !subscription ||
      (subscription.status !== 'ACTIVE' && subscription.status !== 'PENDING_PAYMENT')
    );
  }

  protected choose(plan: PlanCode): void {
    confirmDecision(this.dialog, {
      title: 'billing.choose',
      description: 'billing.confirmPlan',
    }).subscribe(() =>
      this.task.run(
        () => this.api.choose(this.id(), plan),
        () => this.data.reload(),
        (error) => errorKey(error, 'subscription'),
      ),
    );
  }

  protected checkout(id: string): void {
    confirmDecision(this.dialog, {
      title: this.checkoutTitle,
      description: this.payment.mode === 'demo' ? 'billing.confirmDemo' : 'billing.confirmCheckout',
    }).subscribe(() =>
      this.task.run(
        () => this.payment.checkout(id, this.id()),
        ({ checkoutUrl }) => {
          const url = new URL(checkoutUrl, window.location.origin);
          if (
            this.payment.mode === 'external' &&
            url.protocol === 'https:' &&
            !url.username &&
            !url.password
          ) {
            window.location.assign(url.href);
            return;
          }
          if (
            this.payment.mode === 'demo' &&
            url.origin === window.location.origin &&
            url.pathname === '/building/' + encodeURIComponent(this.id()) + '/billing/result'
          ) {
            void this.router.navigateByUrl(url.pathname + url.search);
          }
        },
      ),
    );
  }
}
