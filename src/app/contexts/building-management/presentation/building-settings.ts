import { Component, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin } from 'rxjs';
import { errorKey } from '../../../core/http/error-copy';
import { applyFieldErrors } from '../../../core/http/field-errors';
import { routeBuildingId } from '../../../core/http/building-route';
import { actionState, loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { confirmDecision } from '../../../shared/presentation/decision-dialog';
import { BillingGateway } from '../../billing/application/billing-gateway';
import { AlertGateway } from '../../notification/application/alert-gateway';
import { Threshold } from '../../notification/domain/alert';
import { BuildingGateway } from '../application/building-gateway';
import { Sensor } from '../domain/building';

@Component({
  selector: 'rumi-building-settings',
  imports: [
    DataState,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    TranslatePipe,
  ],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <h1>{{ 'buildings.settingsTitle' | translate }}</h1>
      </header>
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
      @if (data.state(); as result) {
        @if (result.status === 'ready') {
          <article class="surface-card">
            <h2>{{ result.data.building.name }}</h2>
            <p>{{ result.data.building.address }}</p>
            <p>{{ 'buildings.fields.units' | translate }} · {{ result.data.building.units }}</p>
            <p>{{ 'buildings.fields.floors' | translate }} · {{ result.data.building.floors }}</p>
          </article>
          <div class="dashboard-split">
            <article class="surface-card">
              <h2>{{ 'buildings.sensors' | translate }}</h2>
              @let count = result.data.sensors.length;
              @if (sensorLimit(); as limit) {
                <p>{{ 'buildings.sensorUsage' | translate: { count, limit } }}</p>
                @if (count >= limit) {
                  <p class="status-note" role="status">
                    {{ 'buildings.sensorLimitReached' | translate }}
                  </p>
                } @else if (count >= limit * 0.8) {
                  <p class="status-note" role="status">
                    {{ 'buildings.sensorLimitNear' | translate }}
                  </p>
                }
              } @else {
                <p class="muted">{{ 'buildings.sensorCount' | translate: { count } }}</p>
              }
              @if (!result.data.sensors.length) {
                <p>{{ 'buildings.noSensors' | translate }}</p>
              }
              <ul class="data-list">
                @for (sensor of result.data.sensors; track sensor.id) {
                  <li class="stack">
                    <strong
                      >{{ sensor.zone }} ·
                      {{ 'buildings.sensorType.' + sensor.type | translate }}</strong
                    >
                    <span class="badge">{{
                      'buildings.sensorStatus.' + sensor.status | translate
                    }}</span>
                    <div class="row-actions">
                      <button
                        mat-stroked-button
                        type="button"
                        [disabled]="task.running()"
                        (click)="change(sensor)"
                      >
                        {{
                          (sensor.status === 'ACTIVE'
                            ? 'buildings.deactivate'
                            : 'buildings.activate'
                          ) | translate
                        }}
                      </button>
                      <button
                        mat-button
                        type="button"
                        (click)="setSensor(sensor, result.data.thresholds)"
                      >
                        {{ 'buildings.thresholds' | translate }}
                      </button>
                    </div>
                  </li>
                }
              </ul>
            </article>
            <form class="surface-card portal-form" [formGroup]="sensorForm" (ngSubmit)="add()">
              <h2>{{ 'buildings.addSensor' | translate }}</h2>
              <mat-form-field appearance="outline"
                ><mat-label>{{ 'buildings.zone' | translate }}</mat-label
                ><input matInput formControlName="zone" /><mat-error>{{
                  (sensorForm.controls.zone.hasError('server')
                    ? 'validation.server'
                    : 'validation.required'
                  ) | translate
                }}</mat-error></mat-form-field
              >
              <mat-form-field appearance="outline">
                <mat-label>{{ 'buildings.sensorTypeLabel' | translate }}</mat-label>
                <mat-select formControlName="type">
                  <mat-option value="ACCELEROMETER">{{
                    'buildings.sensorType.ACCELEROMETER' | translate
                  }}</mat-option>
                  <mat-option value="INCLINOMETER">{{
                    'buildings.sensorType.INCLINOMETER' | translate
                  }}</mat-option>
                </mat-select>
                <mat-error>{{ 'validation.server' | translate }}</mat-error>
              </mat-form-field>
              <button
                mat-flat-button
                type="submit"
                [disabled]="task.running() || sensorForm.invalid"
              >
                {{ 'common.save' | translate }}
              </button>
            </form>
          </div>
          @if (thresholdForm.controls.sensorId.value) {
            <form
              class="surface-card portal-form"
              [formGroup]="thresholdForm"
              (ngSubmit)="saveThreshold()"
            >
              <h2>{{ 'buildings.thresholds' | translate }}</h2>
              <mat-form-field appearance="outline"
                ><mat-label>{{ 'buildings.warningValue' | translate }}</mat-label
                ><input matInput type="number" min="0" step="any" formControlName="warningValue" />
                <mat-error>{{
                  (thresholdForm.controls.warningValue.hasError('server')
                    ? 'validation.server'
                    : 'validation.required'
                  ) | translate
                }}</mat-error></mat-form-field
              >
              <mat-form-field appearance="outline"
                ><mat-label>{{ 'buildings.criticalValue' | translate }}</mat-label
                ><input matInput type="number" min="0" step="any" formControlName="criticalValue" />
                <mat-error>{{
                  (thresholdForm.controls.criticalValue.hasError('server')
                    ? 'validation.server'
                    : 'validation.required'
                  ) | translate
                }}</mat-error></mat-form-field
              >
              <button
                mat-flat-button
                type="submit"
                [disabled]="
                  task.running() ||
                  thresholdForm.invalid ||
                  thresholdForm.controls.criticalValue.value <=
                    thresholdForm.controls.warningValue.value
                "
              >
                {{ 'common.save' | translate }}
              </button>
              <p class="muted">{{ 'buildings.thresholdRule' | translate }}</p>
            </form>
          }
        }
      }
      @if (task.failure()) {
        <p class="inline-feedback" role="alert">{{ task.failure() | translate }}</p>
      }
    </section>
  `,
})
export class BuildingSettings {
  private readonly buildings = inject(BuildingGateway);
  private readonly billing = inject(BillingGateway);
  private readonly alerts = inject(AlertGateway);
  private readonly forms = inject(FormBuilder).nonNullable;
  private readonly dialog = inject(MatDialog);
  protected readonly id = routeBuildingId();
  protected readonly task = actionState();
  private readonly subscription = loadResource(this.id, (id) => this.billing.current(id));
  protected readonly sensorLimit = computed(() => {
    const state = this.subscription.state();
    return state.status === 'ready' ? state.data?.plan.sensorLimit : undefined;
  });
  protected readonly data = loadResource(this.id, (id) =>
    forkJoin({
      building: this.buildings.details(id),
      sensors: this.buildings.sensors(id),
      thresholds: this.alerts.thresholds(id),
    }),
  );
  protected readonly sensorForm = this.forms.group({
    zone: ['', [Validators.required, Validators.pattern(/\S/)]],
    type: this.forms.control<'ACCELEROMETER' | 'INCLINOMETER'>('ACCELEROMETER'),
  });
  protected readonly thresholdForm = this.forms.group({
    sensorId: [''],
    warningValue: [0, [Validators.required, Validators.min(0)]],
    criticalValue: [1, [Validators.required, Validators.min(0)]],
  });

  protected add(): void {
    this.sensorForm.markAllAsTouched();
    if (this.sensorForm.invalid) return;
    const value = this.sensorForm.getRawValue();
    this.task.run(
      () => this.buildings.addSensor(this.id(), value.zone.trim(), value.type),
      () => {
        this.sensorForm.reset();
        this.data.reload();
      },
      (error) => {
        applyFieldErrors(this.sensorForm, error);
        return errorKey(error);
      },
    );
  }

  protected change(sensor: Sensor): void {
    const status = sensor.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    confirmDecision(this.dialog, {
      title: status === 'ACTIVE' ? 'buildings.activate' : 'buildings.deactivate',
      description: 'buildings.confirmSensor',
    }).subscribe(() =>
      this.task.run(
        () => this.buildings.updateSensor(sensor.id, status),
        () => this.data.reload(),
      ),
    );
  }

  protected setSensor(sensor: Sensor, thresholds: Threshold[]): void {
    const current = thresholds.find((item) => item.sensorId === sensor.id);
    this.thresholdForm.setValue({
      sensorId: sensor.id,
      warningValue: current?.warningValue ?? 0,
      criticalValue: current?.criticalValue ?? 1,
    });
  }

  protected saveThreshold(): void {
    const { sensorId, warningValue, criticalValue } = this.thresholdForm.getRawValue();
    if (this.thresholdForm.invalid || !sensorId || criticalValue <= warningValue) return;
    this.task.run(
      () => this.alerts.saveThreshold(sensorId, this.id(), warningValue, criticalValue),
      () => {
        this.thresholdForm.reset();
        this.data.reload();
      },
      (error) => {
        applyFieldErrors(this.thresholdForm, error);
        return errorKey(error);
      },
    );
  }
}
