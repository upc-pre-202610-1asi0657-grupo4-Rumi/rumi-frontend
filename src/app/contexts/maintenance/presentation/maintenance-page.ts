import { Component, inject, signal } from '@angular/core';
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
import { LimaTime } from '../../../shared/presentation/lima-time';
import { MaintenanceGateway } from '../application/maintenance-gateway';
import { DamageReport, Inspection, ReportSeverity } from '../domain/maintenance';

@Component({
  selector: 'rumi-maintenance-page',
  imports: [
    DataState,
    LimaTime,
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
        <h1>{{ 'maintenance.title' | translate }}</h1>
      </header>
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
      @if (task.failure()) {
        <p class="inline-feedback" role="alert">{{ task.failure() | translate }}</p>
      }
      @if (data.state(); as state) {
        @if (state.status === 'ready') {
          <div class="dashboard-split">
            <article class="surface-card">
              <h2>{{ 'maintenance.inspections' | translate }}</h2>
              @if (!state.data.inspections.length) {
                <p>{{ 'maintenance.noInspections' | translate }}</p>
              }
              <ul class="data-list">
                @for (item of state.data.inspections; track item.id) {
                  <li class="stack">
                    <strong>{{ item.engineerName }}</strong><rumi-lima-time
                      [value]="item.scheduledDate"
                    />
                    <span class="badge">{{ 'maintenance.status.' + item.status | translate }}</span>
                    @if (item.status === 'PENDING' || item.status === 'IN_PROGRESS') {
                      <div class="row-actions">
                        <button
                          mat-stroked-button
                          type="button"
                          [disabled]="task.running()"
                          (click)="moveInspection(item)"
                        >
                          {{
                            (item.status === 'PENDING'
                              ? 'maintenance.start'
                              : 'maintenance.complete'
                            ) | translate
                          }}
                        </button>
                      </div>
                    }
                    @if (item.findings?.length) {
                      <details>
                        <summary>{{ 'maintenance.findings' | translate }}</summary>
                        <ul class="data-list">
                          @for (finding of item.findings; track finding.id) {
                            <li>
                              <span class="badge" [attr.data-severity]="finding.severity">{{
                                'alerts.severity.' + finding.severity | translate
                              }}</span>
                              {{ finding.notes }}
                            </li>
                          }
                        </ul>
                      </details>
                    }
                  </li>
                }
              </ul>
            </article>
            <form
              class="surface-card portal-form"
              [formGroup]="scheduleForm"
              (ngSubmit)="schedule()"
            >
              <h2>{{ 'maintenance.schedule' | translate }}</h2>
              <mat-form-field appearance="outline"
                ><mat-label>{{ 'maintenance.engineer' | translate }}</mat-label
                ><input matInput formControlName="engineerName" />
                <mat-error>{{
                  (scheduleForm.controls.engineerName.hasError('server')
                    ? 'validation.server'
                    : 'validation.required'
                  ) | translate
                }}</mat-error></mat-form-field
              >
              <mat-form-field appearance="outline"
                ><mat-label>{{ 'maintenance.scheduleDate' | translate }}</mat-label
                ><input matInput type="datetime-local" formControlName="date" />
                <mat-error>{{
                  (scheduleForm.controls.date.hasError('server')
                    ? 'validation.server'
                    : 'validation.required'
                  ) | translate
                }}</mat-error></mat-form-field
              >
              <button
                mat-flat-button
                type="submit"
                [disabled]="task.running() || scheduleForm.invalid"
              >
                {{ 'common.save' | translate }}
              </button>
            </form>
          </div>
          <article class="surface-card">
            <h2>{{ 'maintenance.reports' | translate }}</h2>
            @if (!state.data.reports.length) {
              <p>{{ 'maintenance.noReports' | translate }}</p>
            }
            <ul class="data-list">
              @for (report of state.data.reports; track report.id) {
                <li class="stack">
                  <strong>{{ report.zone }}</strong>
                  <p>{{ report.description }}</p>
                  <span class="badge" [attr.data-severity]="report.severity">
                    @if (report.severity) {
                      <span aria-hidden="true">◆</span>
                    }
                    {{
                      (report.severity
                        ? 'alerts.severity.' + report.severity
                        : 'maintenance.unassessed'
                      ) | translate
                    }}
                  </span>
                  <rumi-lima-time [value]="report.reportedAt" />
                  <span>{{ 'maintenance.status.' + report.status | translate }}</span>
                  @if (report.status !== 'RESOLVED') {
                    @if (!report.severity) {
                      <mat-form-field appearance="outline" subscriptSizing="dynamic">
                        <mat-label>{{ 'alerts.severityFilter' | translate }}</mat-label>
                        <mat-select
                          [value]="selectedSeverity()[report.id]"
                          (selectionChange)="pickSeverity(report.id, $event.value)"
                        >
                          @for (severity of severities; track severity) {
                            <mat-option [value]="severity">{{
                              'alerts.severity.' + severity | translate
                            }}</mat-option>
                          }
                        </mat-select>
                      </mat-form-field>
                    }
                    <div class="row-actions">
                      <button
                        mat-stroked-button
                        type="button"
                        (click)="review(report)"
                        [disabled]="
                          task.running() || !(report.severity || selectedSeverity()[report.id])
                        "
                      >
                        {{
                          (report.status === 'REPORTED'
                            ? 'maintenance.review'
                            : 'maintenance.resolve'
                          ) | translate
                        }}
                      </button>
                    </div>
                  }
                </li>
              }
            </ul>
          </article>
        }
      }
    </section>
  `,
})
export class MaintenancePage {
  private readonly api = inject(MaintenanceGateway);
  private readonly dialog = inject(MatDialog);
  protected readonly id = routeBuildingId();
  protected readonly task = actionState();
  protected readonly severities: readonly ReportSeverity[] = ['LOW', 'MEDIUM', 'HIGH'];
  protected readonly selectedSeverity = signal<Record<string, ReportSeverity>>({});
  protected readonly data = loadResource(this.id, (buildingId) =>
    forkJoin({
      inspections: this.api.inspections(buildingId),
      reports: this.api.reports(buildingId),
    }),
  );
  protected readonly scheduleForm = inject(FormBuilder).nonNullable.group({
    engineerName: ['', [Validators.required, Validators.pattern(/\S/)]],
    date: ['', Validators.required],
  });

  protected schedule(): void {
    if (this.scheduleForm.invalid) return;
    const { engineerName, date } = this.scheduleForm.getRawValue();
    const selected = new Date(date + '-05:00');
    if (!Number.isFinite(selected.getTime())) return;
    this.task.run(
      () =>
        this.api.schedule({
          buildingId: this.id(),
          engineerName: engineerName.trim(),
          scheduledDate: selected.toISOString(),
        }),
      () => {
        this.scheduleForm.reset();
        this.data.reload();
      },
      (error) => {
        applyFieldErrors(this.scheduleForm, error, { scheduledDate: 'date' });
        return errorKey(error);
      },
    );
  }

  protected moveInspection(item: Inspection): void {
    const action = item.status === 'PENDING' ? 'start' : 'complete';
    confirmDecision(this.dialog, {
      title: 'maintenance.' + action,
      description: 'maintenance.confirm',
    }).subscribe(() =>
      this.task.run(
        () => this.api.inspectionState(item.id, action),
        () => this.data.reload(),
      ),
    );
  }

  protected pickSeverity(id: string, severity: ReportSeverity): void {
    this.selectedSeverity.update((selection) => ({ ...selection, [id]: severity }));
  }

  protected review(item: DamageReport): void {
    const severity = item.severity ?? this.selectedSeverity()[item.id];
    if (!severity) return;
    const status = item.status === 'REPORTED' ? 'UNDER_REVIEW' : 'RESOLVED';
    confirmDecision(this.dialog, {
      title: status === 'UNDER_REVIEW' ? 'maintenance.review' : 'maintenance.resolve',
      description: 'maintenance.confirm',
    }).subscribe(() =>
      this.task.run(
        () => this.api.review(item.id, severity, status),
        () => this.data.reload(),
      ),
    );
  }
}
