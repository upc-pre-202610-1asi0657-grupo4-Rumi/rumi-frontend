import { Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { gatewayError } from '../../../core/http/gateway';
import { TranslatePipe } from '@ngx-translate/core';
import { errorKey } from '../../../core/http/error-copy';
import { actionState, loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { confirmDecision } from '../../../shared/presentation/decision-dialog';
import { EmptyState } from '../../../shared/presentation/empty-state';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { AlertGateway } from '../application/alert-gateway';
import { Alert, AlertAction, AlertStatus, Severity } from '../domain/alert';

@Component({
  selector: 'rumi-alerts-panel',
  imports: [
    RouterLink,
    TranslatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    DataState,
    EmptyState,
    LimaTime,
  ],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <h1>{{ (alertId() ? 'alerts.details' : 'alerts.title') | translate }}</h1>
        <p>{{ 'alerts.description' | translate }}</p>
      </header>
      <p class="status-note">{{ 'alerts.scope' | translate }}</p>
      @if (alertId()) {
        <div class="row-actions">
          <a mat-stroked-button [routerLink]="[root(), buildingId(), 'alerts']">{{
            'alerts.all' | translate
          }}</a>
        </div>
      } @else {
        <div class="row-actions">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'alerts.statusFilter' | translate }}</mat-label>
            <mat-select [value]="status()" (selectionChange)="status.set($event.value)">
              <mat-option value="ALL">{{ 'common.all' | translate }}</mat-option>
              @for (value of statuses; track value) {
                <mat-option [value]="value">{{ 'alerts.status.' + value | translate }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'alerts.severityFilter' | translate }}</mat-label>
            <mat-select [value]="severity()" (selectionChange)="severity.set($event.value)">
              <mat-option value="ALL">{{ 'common.all' | translate }}</mat-option>
              @for (value of severities; track value) {
                <mat-option [value]="value">{{
                  'alerts.severity.' + value | translate
                }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <button mat-button type="button" (click)="data.reload()">
            {{ 'common.refresh' | translate }}
          </button>
        </div>
      }
      <div aria-live="assertive" class="sr-only">
        @for (item of critical(); track item.id) {
          <p>{{ 'alerts.severity.CRITICAL' | translate }} {{ item.title }}</p>
        }
      </div>
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
      @if (task.failure()) {
        <p class="inline-feedback" role="alert">{{ task.failure() | translate }}</p>
      }
      @if (data.state().status === 'ready') {
        @if (visible().length === 0) {
          <rumi-empty-state titleKey="alerts.emptyTitle" descriptionKey="alerts.emptyDescription" />
        }
        <div class="stack" aria-live="polite">
          @for (item of visible(); track item.id) {
            <article class="surface-card">
              <div class="row-actions">
                <span class="badge" [attr.data-severity]="item.severity">
                  <span aria-hidden="true">◆</span>
                  {{ 'alerts.severity.' + item.severity | translate }}
                </span>
                <span class="badge">{{ 'alerts.status.' + item.status | translate }}</span>
              </div>
              <h2>{{ item.title }}</h2>
              @if (!alertId()) {
                <a [routerLink]="[root(), buildingId(), 'alerts', item.id]">{{
                  'alerts.details' | translate
                }}</a>
              }
              <p>{{ item.message }}</p>
              <p class="muted">
                {{ 'alerts.source.' + item.type | translate }} ·
                <rumi-lima-time [value]="item.occurredAt" />
              </p>
              <p>{{ 'alerts.followGuidance' | translate }}</p>
              <div class="row-actions">
                @if (item.evacuationRequired) {
                  <a mat-flat-button [routerLink]="[root(), buildingId(), 'evacuation']">{{
                    'alerts.plan' | translate
                  }}</a>
                } @else {
                  <a mat-stroked-button [routerLink]="[root(), buildingId(), 'evacuation']">{{
                    'alerts.plan' | translate
                  }}</a>
                }
                @if (manage() && item.status === 'OPEN') {
                  <button
                    mat-stroked-button
                    type="button"
                    [disabled]="task.running()"
                    (click)="update(item, 'acknowledge')"
                  >
                    {{ 'alerts.acknowledge' | translate }}
                  </button>
                }
                @if (manage() && item.status !== 'RESOLVED') {
                  <button
                    mat-stroked-button
                    type="button"
                    [disabled]="task.running()"
                    (click)="update(item, 'resolve')"
                  >
                    {{ 'alerts.resolve' | translate }}
                  </button>
                }
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
})
export class AlertsPanel {
  readonly buildingId = input.required<string>();
  readonly alertId = input<string | null>(null);
  readonly manage = input(false);
  readonly root = input.required<string>();
  private readonly gateway = inject(AlertGateway);
  private readonly dialog = inject(MatDialog);
  protected readonly task = actionState();
  protected readonly status = signal<AlertStatus | 'ALL'>('ALL');
  protected readonly severity = signal<Severity | 'ALL'>('ALL');
  protected readonly statuses: readonly AlertStatus[] = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'];
  protected readonly severities: readonly Severity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  private readonly query = computed(() => ({
    buildingId: this.buildingId(),
    alertId: this.alertId(),
  }));
  protected readonly data = loadResource(
    this.query,
    ({ buildingId, alertId }) =>
      alertId
        ? this.gateway.details(alertId).pipe(
            map((alert) => {
              if (alert.buildingId !== buildingId) throw gatewayError(404);
              return [alert];
            }),
          )
        : this.gateway.list(buildingId),
    (error) => errorKey(error, 'alert'),
  );
  private readonly all = computed(() => {
    const state = this.data.state();
    return state.status === 'ready' ? state.data : [];
  });
  protected readonly critical = computed(() =>
    this.all().filter((item) => item.severity === 'CRITICAL' && item.status === 'OPEN'),
  );
  protected readonly visible = computed(() =>
    this.all().filter(
      (item) =>
        (this.status() === 'ALL' || item.status === this.status()) &&
        (this.severity() === 'ALL' || item.severity === this.severity()),
    ),
  );

  protected update(item: Alert, action: AlertAction): void {
    if (!this.manage() || this.task.running()) return;
    confirmDecision(this.dialog, {
      title: 'alerts.' + action,
      description: 'alerts.confirm.' + action,
    }).subscribe(() =>
      this.task.run(
        () => this.gateway.change(item.id, action),
        () => this.data.reload(),
      ),
    );
  }
}
