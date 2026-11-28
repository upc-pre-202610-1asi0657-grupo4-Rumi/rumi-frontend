import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { SessionStore } from '../../../core/auth/session-store';

@Component({
  selector: 'rumi-billing-result',
  imports: [MatButtonModule, RouterLink, TranslatePipe],
  template: `
    <section class="surface-card">
      <h1>{{ 'billing.result' | translate }}</h1>
      <p>{{ 'billing.resultDescription' | translate }}</p>
      <div class="row-actions">
        <a mat-flat-button [routerLink]="back">{{ 'billing.title' | translate }}</a>
      </div>
    </section>
  `,
})
export class BillingResult {
  private readonly id = inject(ActivatedRoute).snapshot.queryParamMap.get('buildingId');
  protected readonly back =
    this.id && inject(SessionStore).current()?.buildingIds.includes(this.id)
      ? ['/building', this.id, 'billing']
      : ['/building'];
}
