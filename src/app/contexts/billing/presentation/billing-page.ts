import { CurrencyPipe, formatDate } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { finalize, forkJoin, map, of, switchMap } from 'rxjs';
import { routeBuildingId } from '../../../core/http/building-route';
import { errorKey } from '../../../core/http/error-copy';
import { actionState, loadResource } from '../../../core/http/resource';
import { Languages } from '../../../core/i18n/language';
import { DataState } from '../../../shared/presentation/data-state';
import { confirmDecision } from '../../../shared/presentation/decision-dialog';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { BillingGateway } from '../application/billing-gateway';
import { planFromParam } from '../application/plan-onboarding';
import { SubscriptionChanges } from '../application/subscription-changes';
import { PeriodEndChange, PlanCode, Subscription } from '../domain/billing';
import { CheckoutActions, paymentFailure } from './checkout-actions';

@Component({
  selector: 'rumi-billing-page',
  styleUrl: './billing-page.scss',
  imports: [CurrencyPipe, DataState, LimaTime, MatButtonModule, MatTooltipModule, TranslatePipe],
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
          @let subscription = state.data.subscription;
          @if (subscription) {
            @let active = subscription.status === 'ACTIVE';
            @let scheduled = subscription.periodEndChange;
            <section class="surface-card subscription-card" aria-labelledby="subscription-plan">
              <div class="subscription-overview">
                <div>
                  <p class="subscription-label">
                    {{ (active ? 'billing.activePlan' : 'billing.current') | translate }}
                  </p>
                  <h2 id="subscription-plan">
                    {{ 'billing.plan.' + subscription.plan.code | translate }}
                  </h2>
                </div>
                <span class="badge">{{ 'billing.status.' + subscription.status | translate }}</span>
              </div>
              <p class="portal-price">
                {{
                  subscription.plan.price
                    | currency: subscription.plan.currency : 'symbol' : '1.0-2' : language.locale()
                }}
              </p>
              @if (subscription.expiresAt; as expires) {
                @if (active && scheduled?.kind === 'CANCEL') {
                  <p class="status-note" role="status">
                    <strong>{{ 'billing.cancelScheduled' | translate }}</strong><br />
                    {{ 'billing.activeUntil' | translate }} <rumi-lima-time [value]="expires" />
                  </p>
                } @else if (active && scheduled?.kind === 'CHANGE_PLAN') {
                  <p class="status-note" role="status">
                    {{ 'billing.nextPlan' | translate }}
                    <strong>{{ 'billing.plan.' + scheduled.planCode | translate }}</strong><br />
                    {{ 'billing.activeUntil' | translate }} <rumi-lima-time [value]="expires" />
                  </p>
                } @else {
                  <p>{{ 'billing.expires' | translate }} <rumi-lima-time [value]="expires" /></p>
                }
              }
              @if (active) {
                <div class="row-actions">
                  @if (!scheduled) {
                    <button
                      mat-flat-button
                      type="button"
                      [disabled]="task.running()"
                      (click)="checkout(subscription.id, renewTitle)"
                    >
                      {{ renewTitle | translate }}
                    </button>
                    <button
                      mat-stroked-button
                      disabledInteractive
                      type="button"
                      [disabled]="!changes"
                      [matTooltip]="changes ? '' : ('common.comingSoon' | translate)"
                      (click)="changes && plansTitle.focus()"
                    >
                      {{ 'billing.changePlan' | translate }}
                    </button>
                  }
                  @if (scheduled?.kind !== 'CANCEL') {
                    <button
                      mat-button
                      type="button"
                      class="cancellation-action"
                      disabledInteractive
                      [disabled]="!changes || !subscription.expiresAt || task.running()"
                      [matTooltip]="changes ? '' : ('common.comingSoon' | translate)"
                      (click)="scheduleChange(subscription, { kind: 'CANCEL' })"
                    >
                      {{ 'billing.cancelSubscription' | translate }}
                    </button>
                  }
                </div>
              } @else if (subscription.status === 'PENDING_PAYMENT') {
                <div class="row-actions">
                  <button
                    mat-flat-button
                    type="button"
                    [disabled]="task.running()"
                    (click)="checkout(subscription.id)"
                  >
                    {{ checkoutActions.title | translate }}
                  </button>
                </div>
              }
            </section>
          } @else {
            <p class="status-note">{{ 'billing.noSubscription' | translate }}</p>
          }
          @if (checkoutActions.demo) {
            <p class="muted">{{ 'billing.demoScope' | translate }}</p>
          }
          <section class="stack" aria-labelledby="billing-plans">
            <h2 id="billing-plans" #plansTitle tabindex="-1">
              {{ 'billing.availablePlans' | translate }}
            </h2>
            <div class="portal-grid">
              @for (plan of state.data.plans; track plan.id) {
                @let active =
                  subscription?.status === 'ACTIVE' && subscription.plan.code === plan.code;
                @let scheduled = subscription?.periodEndChange;
                @let next = scheduled?.kind === 'CHANGE_PLAN' && scheduled.planCode === plan.code;
                <article
                  class="surface-card"
                  [class.current-plan-card]="active"
                  [class.featured-plan]="
                    plan.code === 'ANNUAL' && subscription?.status !== 'ACTIVE'
                  "
                  [class.selected-plan]="
                    canChoose(subscription) && (plan.code === preferredPlan() || next)
                  "
                >
                  <h3>{{ 'billing.plan.' + plan.code | translate }}</h3>
                  @if (active) {
                    <span class="badge">{{ 'billing.activePlan' | translate }}</span>
                  } @else if (next) {
                    <span class="badge">{{ 'billing.nextPlan' | translate }}</span>
                  } @else if (canChoose(subscription) && plan.code === preferredPlan()) {
                    <span class="badge" role="status">{{
                      'billing.selectedPlan' | translate
                    }}</span>
                  }
                  @if (plan.code === 'ANNUAL' && subscription?.status !== 'ACTIVE') {
                    <span class="badge">{{ 'billing.featured' | translate }}</span>
                  }
                  <strong class="portal-price">{{
                    plan.price | currency: plan.currency : 'symbol' : '1.0-2' : language.locale()
                  }}</strong>
                  <p>{{ 'billing.sensorLimit' | translate: { limit: plan.sensorLimit } }}</p>
                  @if (canChoose(subscription)) {
                    <button
                      mat-stroked-button
                      type="button"
                      [disabled]="task.running()"
                      (click)="choose(plan.code)"
                    >
                      {{ 'billing.choose' | translate }}
                    </button>
                  } @else if (
                    subscription?.status === 'ACTIVE' &&
                    subscription.expiresAt &&
                    changes &&
                    !active &&
                    !scheduled
                  ) {
                    <button
                      mat-stroked-button
                      type="button"
                      [disabled]="task.running()"
                      (click)="
                        scheduleChange(subscription, { kind: 'CHANGE_PLAN', planCode: plan.code })
                      "
                    >
                      {{
                        'billing.switchToPlan'
                          | translate: { plan: ('billing.plan.' + plan.code | translate) }
                      }}
                    </button>
                  }
                </article>
              }
            </div>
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
                    <p>{{ 'billing.reference' | translate }} {{ item.providerPaymentId }}</p>
                    @if (item.provider === 'MERCADOPAGO') {
                      <p>
                        Mercado Pago
                        @if (item.paymentMethod) {
                          · {{ item.paymentMethod }}
                        }
                      </p>
                    }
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
  private readonly translate = inject(TranslateService);
  protected readonly changes = inject(SubscriptionChanges, { optional: true });
  protected readonly checkoutActions = inject(CheckoutActions);
  protected readonly renewTitle = this.checkoutActions.demo
    ? 'billing.demoRenew'
    : 'billing.renewCheckout';
  protected readonly language = inject(Languages);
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
        (current.subscription ? this.api.payments(current.subscription.id, id) : of([])).pipe(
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
    if (!this.checkoutActions.demo) {
      this.checkoutActions.confirm('billing.choose').subscribe(() =>
        this.task.run(
          () =>
            this.api.choose(this.id(), plan).pipe(
              switchMap((subscription) => this.checkoutActions.prepare(this.id(), subscription.id)),
              finalize(() => this.data.reload()),
            ),
          (url) => this.checkoutActions.open(url),
          (error) =>
            errorKey(error, 'subscription') === 'billing.existingSubscription'
              ? 'billing.existingSubscription'
              : paymentFailure(error),
        ),
      );
      return;
    }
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

  protected checkout(id: string, title = this.checkoutActions.title): void {
    this.checkoutActions.confirm(title).subscribe(() =>
      this.task.run(
        () => this.checkoutActions.prepare(this.id(), id),
        (url) => this.checkoutActions.open(url),
        paymentFailure,
      ),
    );
  }

  protected scheduleChange(subscription: Subscription, change: PeriodEndChange): void {
    const changes = this.changes;
    if (!changes || !subscription.expiresAt) return;
    const cancellation = change.kind === 'CANCEL';
    const date = formatDate(
      subscription.expiresAt,
      'dd/MM/yyyy HH:mm',
      this.language.locale(),
      '-0500',
    );
    const deadline = date + ' ' + this.translate.instant('common.limaTime');
    confirmDecision(this.dialog, {
      title: cancellation ? 'billing.confirmCancelTitle' : 'billing.confirmChangeTitle',
      description: cancellation
        ? 'billing.confirmCancelDescription'
        : 'billing.confirmChangeDescription',
      descriptionParams: {
        deadline,
        plan:
          change.kind === 'CHANGE_PLAN'
            ? this.translate.instant('billing.plan.' + change.planCode)
            : '',
      },
      confirmLabel: cancellation ? 'billing.scheduleCancellation' : 'billing.schedulePlanChange',
      dismissLabel: 'billing.keepPlan',
    }).subscribe(() =>
      this.task.run(
        () => changes.schedule(subscription.id, subscription.buildingId, change),
        () => this.data.reload(),
      ),
    );
  }
}
