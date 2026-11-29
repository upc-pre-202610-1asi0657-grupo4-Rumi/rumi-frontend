import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { SessionStore } from '../../../core/auth/session-store';

@Component({
  selector: 'rumi-billing-result',
  imports: [MatButton, RouterLink, TranslatePipe],
  template: `
    <section class="surface-card stack">
      <h1>{{ 'billing.result' | translate }}</h1>
      @if (state) {
        <p class="status-note" role="status">{{ 'billing.resultStatus.' + state | translate }}</p>
      }
      @if (reference) {
        <p>{{ 'billing.reference' | translate }} {{ reference }}</p>
      }
      <p>{{ 'billing.resultDescription' | translate }}</p>
      <div class="row-actions">
        <a mat-flat-button [routerLink]="back">{{ 'billing.refreshPlan' | translate }}</a>
      </div>
    </section>
  `,
})
export class BillingResult {
  private readonly route = inject(ActivatedRoute).snapshot;
  private readonly id =
    this.route.paramMap.get('buildingId') ?? this.route.queryParamMap.get('buildingId');
  private readonly requestedStatus = this.route.queryParamMap.get('status');
  private readonly paymentId = this.route.queryParamMap.get('payment_id');
  protected readonly state = ['approved', 'pending', 'failure'].find(
    (value) => value === this.requestedStatus,
  );
  protected readonly reference = /^[a-zA-Z0-9_-]{1,100}$/.test(this.paymentId ?? '')
    ? this.paymentId
    : null;
  protected readonly back =
    this.id && inject(SessionStore).current()?.buildingIds.includes(this.id)
      ? ['/building', this.id, 'billing']
      : ['/building'];
}
