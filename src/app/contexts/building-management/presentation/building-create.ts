import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { errorKey } from '../../../core/http/error-copy';
import { applyFieldErrors } from '../../../core/http/field-errors';
import { actionState } from '../../../core/http/resource';
import { planFromParam } from '../../billing/application/plan-onboarding';
import { AuthFacade } from '../../iam/application/auth-facade';
import { BuildingGateway } from '../application/building-gateway';
import { refreshMembership } from '../application/membership-refresh';
import { RecentBuildingRegistration } from '../application/recent-building-registration';

@Component({
  selector: 'rumi-building-create',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    TranslatePipe,
  ],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <h1>{{ 'buildings.new' | translate }}</h1>
      </header>
      @if (!created()) {
        <form class="surface-card portal-form" [formGroup]="form" (ngSubmit)="save()">
          @for (field of fields; track field) {
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>{{ 'buildings.fields.' + field | translate }}</mat-label>
              <input
                matInput
                [type]="field === 'name' || field === 'address' ? 'text' : 'number'"
                [formControlName]="field"
              />
              <mat-error>{{
                (form.controls[field].hasError('server')
                  ? 'validation.server'
                  : 'validation.required'
                ) | translate
              }}</mat-error>
            </mat-form-field>
          }
          <button mat-flat-button [disabled]="createTask.running()" type="submit">
            {{ 'common.save' | translate }}
          </button>
          @if (createTask.failure()) {
            <p role="alert">{{ createTask.failure() | translate }}</p>
          }
        </form>
      } @else {
        <div class="surface-card">
          <p role="status">
            {{ (syncTask.running() ? 'buildings.syncing' : 'buildings.created') | translate }}
          </p>
          <button
            mat-flat-button
            type="button"
            [disabled]="syncTask.running()"
            [attr.aria-busy]="syncTask.running()"
            (click)="sync()"
          >
            {{ 'common.continue' | translate }}
          </button>
          @if (syncTask.failure()) {
            <p role="alert">{{ 'invites.syncPending' | translate }}</p>
          }
        </div>
      }
    </section>
  `,
})
export class BuildingCreate {
  private readonly api = inject(BuildingGateway);
  private readonly auth = inject(AuthFacade);
  private readonly recentRegistration = inject(RecentBuildingRegistration);
  private readonly router = inject(Router);
  private readonly plan = planFromParam(inject(ActivatedRoute).snapshot.queryParamMap.get('plan'));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly createTask = actionState();
  protected readonly syncTask = actionState();
  protected readonly created = signal('');
  protected readonly fields = ['name', 'address', 'floors', 'constructionYear', 'units'] as const;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    address: ['', [Validators.required, Validators.maxLength(200), Validators.pattern(/\S/)]],
    floors: [1, [Validators.required, Validators.min(1)]],
    constructionYear: [
      2020,
      [Validators.required, Validators.min(1800), Validators.max(new Date().getFullYear())],
    ],
    units: [4, [Validators.required, Validators.min(1)]],
  });

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.host.nativeElement.querySelector<HTMLInputElement>('input.ng-invalid')?.focus();
      return;
    }
    const input = this.form.getRawValue();
    this.createTask.run(
      () => this.api.create({ ...input, name: input.name.trim(), address: input.address.trim() }),
      (building) => {
        this.recentRegistration.remember(building.id);
        this.created.set(building.id);
        this.sync();
      },
      (error) => {
        const field = applyFieldErrors(this.form, error);
        if (field)
          this.host.nativeElement
            .querySelector<HTMLInputElement>('input[formControlName="' + field + '"]')
            ?.focus();
        return errorKey(error);
      },
    );
  }

  protected sync(): void {
    const id = this.created();
    if (!id) return;
    this.syncTask.run(
      () => refreshMembership(this.auth, id),
      () => {
        if (this.plan)
          void this.router.navigate(['/building', id, 'billing'], {
            queryParams: { plan: this.plan },
          });
        else void this.router.navigate(['/building', id]);
      },
    );
  }
}
