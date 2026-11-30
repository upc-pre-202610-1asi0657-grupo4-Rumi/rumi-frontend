import { Component, inject } from '@angular/core';
import {
  FormControl,
  FormRecord,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import {
  platformReasonMax,
  platformReasonMin,
  validPlatformReason,
} from '../domain/platform-permissions';

export interface WriteField {
  name: string;
  label: string;
  type?: 'email' | 'date' | 'datetime-local';
  min?: string;
  max?: string;
  value?: string;
  required?: boolean;
  options?: { value: string; label: string; translate?: boolean }[];
  pattern?: RegExp;
}

export interface WriteDialogData {
  title: string;
  fields: WriteField[];
  target?: string;
  confirmation?: string;
  preview?: string;
  guidance?: string;
}

export interface WriteDialogResult {
  reason: string;
  values: Record<string, string>;
}

const nonblank = (control: { value: string }): ValidationErrors | null =>
  control.value.trim() ? null : { required: true };

@Component({
  selector: 'rumi-platform-write-dialog',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    TranslatePipe,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.title | translate }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content class="stack">
        @if (data.target) {
          <p>
            <strong>{{ data.target }}</strong>
          </p>
        }
        @if (data.preview) {
          <p class="status-note" style="white-space: pre-wrap">{{ data.preview }}</p>
        }
        @if (data.guidance) {
          <p class="status-note">{{ data.guidance | translate }}</p>
        }
        @for (field of data.fields; track field.name) {
          <mat-form-field appearance="outline" class="full-field">
            <mat-label>{{ field.label | translate }}</mat-label>
            @if (field.options; as options) {
              <mat-select [formControlName]="field.name">
                @for (option of options; track option.value) {
                  <mat-option [value]="option.value">{{
                    option.translate ? (option.label | translate) : option.label
                  }}</mat-option>
                }
              </mat-select>
            } @else {
              <input
                matInput
                [type]="field.type ?? 'text'"
                [formControlName]="field.name"
                [attr.min]="field.min ?? null"
                [attr.max]="field.max ?? null"
              />
            }
            <mat-error>{{ 'platform.invalidField' | translate }}</mat-error>
          </mat-form-field>
        }
        <p class="muted">{{ 'platform.auditNotice' | translate }}</p>
        <mat-form-field appearance="outline" class="full-field">
          <mat-label>{{ 'common.reason' | translate }}</mat-label>
          <textarea
            matInput
            formControlName="reason"
            rows="3"
            [attr.maxlength]="reasonMax"
            required
          ></textarea>
          <mat-hint>{{
            'platform.reasonLength' | translate: { min: reasonMin, max: reasonMax }
          }}</mat-hint>
          <mat-error>{{
            'platform.requiredReason' | translate: { min: reasonMin, max: reasonMax }
          }}</mat-error>
        </mat-form-field>
        @if (data.confirmation; as expected) {
          <p>
            {{ 'platform.typeConfirmation' | translate }} <strong>{{ expected }}</strong>
          </p>
          <mat-form-field appearance="outline" class="full-field">
            <mat-label>{{ 'platform.confirmation' | translate }}</mat-label>
            <input matInput formControlName="confirmation" autocomplete="off" required />
            <mat-error>{{ 'platform.confirmMismatch' | translate }}</mat-error>
          </mat-form-field>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" [mat-dialog-close]="undefined">
          {{ 'common.cancel' | translate }}
        </button>
        <button mat-flat-button type="submit">{{ 'common.confirm' | translate }}</button>
      </mat-dialog-actions>
    </form>
  `,
})
export class PlatformWriteDialog {
  protected readonly data = inject<WriteDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<PlatformWriteDialog, WriteDialogResult>>(MatDialogRef);
  protected readonly form = new FormRecord<FormControl<string>>({});
  protected readonly reasonMin = platformReasonMin;
  protected readonly reasonMax = platformReasonMax;

  constructor() {
    for (const field of this.data.fields) {
      const validators = [
        ...(field.required === false ? [] : [nonblank]),
        ...(field.type === 'email' ? [Validators.email] : []),
        ...(field.pattern ? [Validators.pattern(field.pattern)] : []),
        (control: { value: string }) =>
          (field.min && control.value < field.min) || (field.max && control.value > field.max)
            ? { range: true }
            : null,
      ];
      this.form.addControl(
        field.name,
        new FormControl(field.value ?? '', { nonNullable: true, validators }),
      );
    }
    this.form.addControl(
      'reason',
      new FormControl('', {
        nonNullable: true,
        validators: [(control) => (validPlatformReason(control.value) ? null : { length: true })],
      }),
    );
    const expected = this.data.confirmation;
    this.form.addControl(
      'confirmation',
      new FormControl('', {
        nonNullable: true,
        validators: expected
          ? [(control) => (control.value.trim() === expected ? null : { match: true })]
          : [],
      }),
    );
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { reason, ...values } = this.form.getRawValue();
    this.ref.close({ reason: reason.trim(), values });
  }
}
