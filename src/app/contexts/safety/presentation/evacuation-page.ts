import { Component, inject, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { routeBuildingId } from '../../../core/http/building-route';
import { actionState, loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { EmptyState } from '../../../shared/presentation/empty-state';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { SafetyGateway } from '../application/safety-gateway';
import { EvacuationPlan, EvacuationRoute, SafePoint } from '../domain/safety';

function routeForm(item: EvacuationRoute) {
  return new FormGroup({
    id: new FormControl(item.id, { nonNullable: true }),
    description: new FormControl(item.description, {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/)],
    }),
    mapUrl: new FormControl(item.mapUrl ?? '', { nonNullable: true }),
  });
}
function pointForm(item: SafePoint) {
  return new FormGroup({
    id: new FormControl(item.id, { nonNullable: true }),
    name: new FormControl(item.name, {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/)],
    }),
    latitude: new FormControl(item.location.latitude, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(-90), Validators.max(90)],
    }),
    longitude: new FormControl(item.location.longitude, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(-180), Validators.max(180)],
    }),
  });
}

@Component({
  selector: 'rumi-evacuation-page',
  imports: [
    DataState,
    EmptyState,
    LimaTime,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    TranslatePipe,
  ],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <h1>{{ 'safety.plan' | translate }}</h1>
        <p>{{ 'alerts.followGuidance' | translate }}</p>
      </header>
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
      @if (data.state(); as state) {
        @if (state.status === 'ready') {
          @if (state.data; as plan) {
            @if (editing()) {
              <form class="surface-card portal-form" [formGroup]="form" (ngSubmit)="save(plan)">
                <h2>{{ 'safety.edit' | translate }}</h2>
                <h3>{{ 'safety.routes' | translate }}</h3>
                <div formArrayName="routes" class="stack">
                  @for (group of form.controls.routes.controls; track group; let i = $index) {
                    <div [formGroupName]="i" class="stack">
                      <mat-form-field appearance="outline"
                        ><mat-label>{{ 'safety.routeDescription' | translate }}</mat-label
                        ><textarea matInput formControlName="description"></textarea>
                      </mat-form-field>
                    </div>
                  }
                </div>
                <button mat-stroked-button type="button" (click)="addRoute()">
                  {{ 'safety.addRoute' | translate }}
                </button>
                <h3>{{ 'safety.points' | translate }}</h3>
                <div formArrayName="points" class="stack">
                  @for (group of form.controls.points.controls; track group; let i = $index) {
                    <div class="stack" [formGroupName]="i">
                      <mat-form-field appearance="outline"
                        ><mat-label>{{ 'safety.pointName' | translate }}</mat-label
                        ><input matInput formControlName="name"
                      /></mat-form-field>
                      <mat-form-field appearance="outline"
                        ><mat-label>{{ 'safety.latitude' | translate }}</mat-label
                        ><input matInput type="number" step="any" formControlName="latitude"
                      /></mat-form-field>
                      <mat-form-field appearance="outline"
                        ><mat-label>{{ 'safety.longitude' | translate }}</mat-label
                        ><input matInput type="number" step="any" formControlName="longitude"
                      /></mat-form-field>
                    </div>
                  }
                </div>
                <button mat-stroked-button type="button" (click)="addPoint()">
                  {{ 'safety.addPoint' | translate }}
                </button>
                <div class="row-actions">
                  <button mat-flat-button type="submit" [disabled]="task.running() || form.invalid">
                    {{ 'common.save' | translate }}
                  </button>
                  <button mat-button type="button" (click)="editing.set(false)">
                    {{ 'common.cancel' | translate }}
                  </button>
                </div>
                @if (task.failure()) {
                  <p role="alert">{{ task.failure() | translate }}</p>
                }
              </form>
            } @else {
              <article class="surface-card">
                <p class="muted">
                  {{ 'safety.updated' | translate }} <rumi-lima-time [value]="plan.updatedAt" />
                </p>
                <h2>{{ 'safety.routes' | translate }}</h2>
                <ul class="data-list">
                  @for (item of plan.routes; track item.id) {
                    <li class="stack">
                      <p>{{ item.description }}</p>
                      @if (item.mapUrl) {
                        <a [href]="item.mapUrl" target="_blank" rel="noopener noreferrer">{{
                          'safety.openMap' | translate
                        }}</a>
                      }
                    </li>
                  }
                </ul>
                <h2>{{ 'safety.points' | translate }}</h2>
                <ul class="data-list">
                  @for (item of plan.safePoints; track item.id) {
                    <li>{{ item.name }}</li>
                  }
                </ul>
                @if (manage && api.editable) {
                  <div class="row-actions">
                    <button mat-flat-button type="button" (click)="edit(plan)">
                      {{ 'safety.edit' | translate }}
                    </button>
                  </div>
                } @else if (manage) {
                  <p class="muted">{{ 'safety.editUnavailable' | translate }}</p>
                }
              </article>
            }
          } @else {
            <rumi-empty-state titleKey="safety.noPlan" descriptionKey="safety.noPlanDescription" />
          }
        }
      }
    </section>
  `,
})
export class EvacuationPage {
  protected readonly api = inject(SafetyGateway);
  protected readonly manage = inject(ActivatedRoute).snapshot.data['manage'] === true;
  protected readonly id = routeBuildingId();
  protected readonly data = loadResource(this.id, (id) => this.api.plan(id));
  protected readonly task = actionState();
  protected readonly editing = signal(false);
  protected readonly form = new FormGroup({
    routes: new FormArray<ReturnType<typeof routeForm>>([]),
    points: new FormArray<ReturnType<typeof pointForm>>([]),
  });

  protected edit(plan: EvacuationPlan): void {
    this.form.controls.routes.clear();
    this.form.controls.points.clear();
    plan.routes.forEach((item) => this.form.controls.routes.push(routeForm(item)));
    plan.safePoints.forEach((item) => this.form.controls.points.push(pointForm(item)));
    this.editing.set(true);
  }

  protected addRoute(): void {
    this.form.controls.routes.push(routeForm({ id: crypto.randomUUID(), description: '' }));
  }

  protected addPoint(): void {
    this.form.controls.points.push(
      pointForm({
        id: crypto.randomUUID(),
        name: '',
        location: { latitude: -12.12, longitude: -77.03 },
      }),
    );
  }

  protected save(plan: EvacuationPlan): void {
    if (this.form.invalid || !this.manage || !this.api.editable) return;
    const { routes, points } = this.form.getRawValue();
    this.task.run(
      () =>
        this.api.savePlan({
          ...plan,
          routes: routes.map((item) => ({ ...item, description: item.description.trim() })),
          safePoints: points.map(({ id, name, latitude, longitude }) => ({
            id,
            name: name.trim(),
            location: { latitude, longitude },
          })),
        }),
      () => {
        this.editing.set(false);
        this.data.reload();
      },
    );
  }
}
