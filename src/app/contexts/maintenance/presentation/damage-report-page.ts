import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { of, switchMap, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { routeBuildingId } from '../../../core/http/building-route';
import { actionState } from '../../../core/http/resource';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { FileUpload, MaintenanceGateway } from '../application/maintenance-gateway';
import { validDamagePhoto } from '../domain/damage-photo';
import { DamageReport } from '../domain/maintenance';

@Component({
  selector: 'rumi-damage-report-page',
  imports: [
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
        <h1>{{ 'maintenance.report' | translate }}</h1>
        <p>{{ 'maintenance.reportDescription' | translate }}</p>
      </header>
      <form class="surface-card portal-form" [formGroup]="form" (ngSubmit)="save()">
        <mat-form-field appearance="outline"
          ><mat-label>{{ 'buildings.zone' | translate }}</mat-label
          ><input matInput formControlName="zone"
        /></mat-form-field>
        <mat-form-field appearance="outline"
          ><mat-label>{{ 'maintenance.description' | translate }}</mat-label
          ><textarea matInput rows="4" formControlName="description"></textarea>
        </mat-form-field>
        <label for="report-photo">{{ 'maintenance.photo' | translate }}</label>
        <input
          id="report-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          (change)="chooseFile($event)"
        />
        @if (demo) {
          <p class="muted">{{ 'maintenance.demoPhoto' | translate }}</p>
        }
        @if (invalidPhoto()) {
          <p role="alert">{{ 'maintenance.invalidPhoto' | translate }}</p>
        }
        <button
          mat-flat-button
          type="submit"
          [disabled]="
            form.invalid || !file() || task.running() || !upload.available || submitted() !== null
          "
        >
          {{ 'maintenance.send' | translate }}
        </button>
        @if (submitted(); as result) {
          <p role="status">
            {{ 'maintenance.sent' | translate }} <rumi-lima-time [value]="result.reportedAt" />
          </p>
        }
        @if (task.failure()) {
          <p role="alert">{{ task.failure() | translate }}</p>
        }
      </form>
    </section>
  `,
})
export class DamageReportPage {
  protected readonly demo = environment.useMocks;
  protected readonly upload = inject(FileUpload);
  private readonly api = inject(MaintenanceGateway);
  protected readonly id = routeBuildingId();
  protected readonly task = actionState();
  protected readonly file = signal<File | null>(null);
  protected readonly submitted = signal<DamageReport | null>(null);
  protected readonly invalidPhoto = signal(false);
  private uploaded: { file: File; buildingId: string; url: string } | null = null;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    zone: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    description: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(1000)]],
  });

  protected chooseFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const valid = !!file && validDamagePhoto(file);
    this.uploaded = null;
    this.invalidPhoto.set(!!file && !valid);
    this.file.set(valid ? file : null);
  }

  protected save(): void {
    const file = this.file();
    if (!this.upload.available || !file || this.form.invalid || this.submitted()) return;
    const { zone, description } = this.form.getRawValue();
    const buildingId = this.id();
    const uploaded = this.uploaded;
    const photo =
      uploaded?.file === file && uploaded.buildingId === buildingId
        ? of(uploaded.url)
        : this.upload.attach(file, buildingId).pipe(
            tap((url) => {
              this.uploaded = { file, buildingId, url };
            }),
          );
    this.task.run(
      () =>
        photo.pipe(
          switchMap((url) =>
            this.api.report({
              buildingId,
              zone: zone.trim(),
              description: description.trim(),
              photoUrl: url,
              photoTakenAt: new Date(file.lastModified || Date.now()).toISOString(),
            }),
          ),
        ),
      (item) => this.submitted.set(item),
    );
  }
}
