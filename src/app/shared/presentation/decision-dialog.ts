import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable, filter } from 'rxjs';

export interface Decision {
  title: string;
  description: string;
  descriptionParams?: Record<string, string | number>;
  confirmLabel?: string;
  dismissLabel?: string;
  needsReason?: boolean;
}

@Component({
  selector: 'rumi-decision-dialog',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    TranslatePipe,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.title | translate }}</h2>
    <mat-dialog-content>
      <p>{{ data.description | translate: data.descriptionParams }}</p>
      @if (data.needsReason) {
        <mat-form-field appearance="outline" class="full-field">
          <mat-label>{{ 'common.reason' | translate }}</mat-label>
          <textarea matInput [formControl]="reason" maxlength="300" rows="3"></textarea>
        </mat-form-field>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="undefined">
        {{ data.dismissLabel ?? 'common.cancel' | translate }}
      </button>
      <button
        mat-flat-button
        type="button"
        [disabled]="data.needsReason && reason.invalid"
        (click)="confirm()"
      >
        {{ data.confirmLabel ?? 'common.confirm' | translate }}
      </button>
    </mat-dialog-actions>
  `,
})
export class DecisionDialog {
  protected readonly data = inject<Decision>(MAT_DIALOG_DATA);
  protected readonly reason = new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.maxLength(300),
      Validators.pattern(/^\s*\S[\s\S]*$/),
    ],
  });
  private readonly ref = inject<MatDialogRef<DecisionDialog, string>>(MatDialogRef);

  protected confirm(): void {
    const reason = this.reason.value.trim();
    if (!this.data.needsReason || reason) this.ref.close(reason);
  }
}

export function confirmDecision(dialog: MatDialog, data: Decision): Observable<string> {
  return dialog
    .open<DecisionDialog, Decision, string>(DecisionDialog, { data, maxWidth: '30rem' })
    .afterClosed()
    .pipe(filter((value): value is string => value !== undefined));
}
