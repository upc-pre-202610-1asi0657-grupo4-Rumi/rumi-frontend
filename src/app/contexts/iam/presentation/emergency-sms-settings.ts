import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { environment } from '../../../../environments/environment';
import { actionState, loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { confirmDecision } from '../../../shared/presentation/decision-dialog';
import { AlertPhoneGateway } from '../application/alert-phone-gateway';
import { AuthFacade } from '../application/auth-facade';
import { peruvianMobile } from '../domain/alert-phone';

@Component({
  selector: 'rumi-emergency-sms-settings',
  imports: [
    DataState,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    TranslatePipe,
  ],
  styles: `
    :host {
      display: block;
    }

    .sms-form {
      max-inline-size: 34rem;
    }

    .masked-number {
      white-space: nowrap;
    }
  `,
  template: `
    <section class="surface-card stack" aria-labelledby="emergency-sms-title">
      <header>
        <h2 id="emergency-sms-title">{{ 'profile.sms.title' | translate }}</h2>
        <p>{{ 'profile.sms.description' | translate }}</p>
        @if (demo) {
          <p class="muted">{{ 'profile.sms.demo' | translate }}</p>
        }
      </header>
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
      @if (notice()) {
        <p role="status">{{ notice() | translate }}</p>
      }
      @if (task.failure()) {
        <p role="alert">{{ task.failure() | translate }}</p>
      }
      @if (data.state(); as state) {
        @if (state.status === 'ready') {
          @if (state.data; as maskedPhone) {
            <div class="row-actions">
              <p>
                {{ 'profile.sms.savedPhone' | translate }}
                <bdi class="masked-number">{{ maskedPhone }}</bdi>
              </p>
              <button
                mat-stroked-button
                type="button"
                [disabled]="task.running()"
                (click)="withdraw()"
              >
                {{ 'profile.sms.withdraw' | translate }}
              </button>
            </div>
          }
          <form class="stack sms-form" [formGroup]="form" (ngSubmit)="save()">
            <mat-form-field appearance="outline">
              <mat-label>{{ 'profile.sms.phone' | translate }}</mat-label>
              <input matInput type="tel" autocomplete="tel" formControlName="phone" />
              <mat-hint>{{ 'profile.sms.format' | translate }}</mat-hint>
              <mat-error>{{ 'profile.sms.invalidPhone' | translate }}</mat-error>
            </mat-form-field>
            <div>
              <mat-checkbox
                formControlName="smsConsent"
                required
                [aria-describedby]="consentError ? 'emergency-sms-consent-error' : ''"
              >
                {{ 'profile.sms.consent' | translate }}
              </mat-checkbox>
              @if (consentError) {
                <p id="emergency-sms-consent-error" class="inline-feedback" role="alert">
                  {{ 'profile.sms.consentRequired' | translate }}
                </p>
              }
            </div>
            <div>
              <button mat-flat-button type="submit" [disabled]="task.running()">
                {{ (state.data ? 'profile.sms.update' : 'profile.sms.save') | translate }}
              </button>
            </div>
          </form>
        }
      }
    </section>
  `,
})
export class EmergencySmsSettings {
  private readonly gateway = inject(AlertPhoneGateway);
  private readonly dialog = inject(MatDialog);
  private readonly auth = inject(AuthFacade);
  protected readonly demo = environment.useMocks;
  protected readonly data = loadResource(
    computed(() => this.auth.session()?.userId),
    () => this.gateway.current(),
  );
  protected readonly task = actionState();
  protected readonly notice = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    phone: ['', [Validators.required, Validators.pattern(peruvianMobile)]],
    smsConsent: [false, Validators.requiredTrue],
  });

  protected get consentError(): boolean {
    const consent = this.form.controls.smsConsent;
    return consent.touched && consent.invalid;
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.notice.set('');
    this.task.run(
      () => this.gateway.giveConsent(this.form.getRawValue().phone),
      () => this.saved('profile.sms.saved'),
    );
  }

  protected withdraw(): void {
    confirmDecision(this.dialog, {
      title: 'profile.sms.withdrawTitle',
      description: 'profile.sms.withdrawDescription',
      confirmLabel: 'profile.sms.withdraw',
    }).subscribe(() => {
      this.notice.set('');
      this.task.run(
        () => this.gateway.withdraw(),
        () => this.saved('profile.sms.withdrawn'),
      );
    });
  }

  private saved(key: string): void {
    this.form.reset();
    this.notice.set(key);
    this.data.reload();
  }
}
