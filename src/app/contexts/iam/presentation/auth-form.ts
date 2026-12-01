import { Location } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatError, MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { finalize, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DemoAccess } from '../../../core/auth/demo-access';
import { tokenFromFragment } from '../../../core/auth/token-fragment';
import { ErrorContext, errorKey, retryAfterSeconds } from '../../../core/http/error-copy';
import { applyFieldErrors } from '../../../core/http/field-errors';
import { Notifications } from '../../../shared/presentation/notifications';
import { planDestination, planFromParam } from '../../billing/application/plan-onboarding';
import { AuthFacade } from '../application/auth-facade';
import { returnUrlForRole, roleHome } from '../domain/auth';

export type AuthMode = 'login' | 'administrator' | 'resident' | 'forgot' | 'reset';

function validPassword(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (typeof value !== 'string' || value.length === 0) return null;
  return Array.from(value).length < 8 || new TextEncoder().encode(value).length > 72
    ? { passwordSize: true }
    : null;
}

function matchesPassword(control: AbstractControl): ValidationErrors | null {
  const password: unknown = control.parent?.get('password')?.value;
  return control.value && password !== control.value ? { mismatch: true } : null;
}

@Component({
  selector: 'rumi-auth-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslatePipe,
    MatButtonModule,
    MatFormField,
    MatLabel,
    MatError,
    MatInput,
    MatSuffix,
    MatProgressSpinner,
  ],
  templateUrl: './auth-form.html',
  styleUrl: './auth-form.scss',
})
export class AuthForm {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly auth = inject(AuthFacade);
  private readonly notifications = inject(Notifications);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder);
  private readonly demoAccess = inject(DemoAccess, { optional: true });

  protected readonly mode = this.route.snapshot.data['mode'] as AuthMode;
  protected readonly registerMode = this.mode === 'administrator' || this.mode === 'resident';
  protected readonly hasPassword = this.mode !== 'forgot';
  protected readonly useMocks = environment.useMocks;
  protected readonly demos = this.demoAccess?.options ?? environment.demoAccounts;
  protected readonly returnQuery = {
    returnUrl: this.route.snapshot.queryParamMap.get('returnUrl'),
    plan: planFromParam(this.route.snapshot.queryParamMap.get('plan')),
  };
  protected readonly resetToken =
    this.mode === 'reset'
      ? (tokenFromFragment(this.route.snapshot.fragment) ??
        (this.useMocks ? this.route.snapshot.queryParamMap.get('token') : null))
      : null;
  protected readonly error = signal(
    this.mode === 'login' && this.router.currentNavigation()?.extras.state?.['sessionClosed']
      ? 'errors.sessionExpired'
      : '',
  );
  protected readonly errorParams = signal<Record<string, number>>({});
  protected readonly working = signal(false);
  protected readonly passwordVisible = signal(false);
  protected readonly recoverySent = signal(false);
  protected readonly demoResetToken = signal<string | null>(null);

  protected readonly form = this.formBuilder.nonNullable.group({
    email: [
      '',
      this.mode === 'reset'
        ? []
        : [Validators.required, Validators.email, Validators.maxLength(254)],
    ],
    fullName: [
      '',
      this.registerMode
        ? [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]
        : [],
    ],
    password: [
      '',
      this.mode === 'login'
        ? [Validators.required]
        : this.hasPassword
          ? [Validators.required, validPassword]
          : [],
    ],
    confirmation: [
      '',
      this.registerMode || this.mode === 'reset' ? [Validators.required, matchesPassword] : [],
    ],
  });

  constructor() {
    if (
      this.mode === 'reset' &&
      (this.route.snapshot.fragment || this.route.snapshot.queryParamMap.has('token'))
    ) {
      this.location.replaceState('/reset-password');
    }
    this.form.controls.password.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.form.controls.confirmation.updateValueAndValidity();
      });
  }

  protected fillDemo(id: string): void {
    if (this.mode !== 'login' || this.working()) return;
    const credentials = this.demoAccess?.credentials(id);
    if (credentials) {
      this.form.patchValue(credentials);
      this.error.set('');
      this.host.nativeElement.querySelector<HTMLButtonElement>('button[type=submit]')?.focus();
      return;
    }

    const account = environment.demoAccounts.find((option) => option.id === id);
    if (!account) return;
    this.form.patchValue({ email: account.email, password: '' });
    this.passwordVisible.set(false);
    this.error.set('');
    this.focusField('password');
  }

  protected submit(): void {
    if (this.working()) return;
    this.error.set('');
    this.errorParams.set({});
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      const firstInvalid = Object.keys(this.form.controls).find(
        (name) => this.form.get(name)?.invalid,
      );
      if (firstInvalid) this.focusField(firstInvalid);
      return;
    }

    const { email, password, fullName } = this.form.getRawValue();
    switch (this.mode) {
      case 'login':
        this.execute(
          this.auth.signIn({ email, password }),
          (session) => {
            const target = returnUrlForRole(this.returnQuery.returnUrl, session.role);
            const plan = this.returnQuery.plan;
            const setup = target === roleHome[session.role] ? planDestination(session, plan) : null;
            if (setup) {
              void this.router.navigate(setup, { queryParams: { plan }, replaceUrl: true });
            } else {
              void this.router.navigateByUrl(target, { replaceUrl: true });
            }
          },
          'login',
        );
        break;
      case 'administrator':
      case 'resident':
        this.execute(
          this.auth.register(
            { email, password, fullName: fullName.trim() },
            this.mode === 'administrator' ? 'ADMINISTRATOR' : 'RESIDENT',
          ),
          () => {
            this.notifications.show('auth.registered');
            void this.router.navigate(['/login'], { queryParams: this.returnQuery });
          },
          'register',
        );
        break;
      case 'forgot':
        this.execute(this.auth.forgotPassword(email), (token) => {
          this.recoverySent.set(true);
          this.demoResetToken.set(token);
        });
        break;
      case 'reset':
        if (!this.resetToken) return;
        this.execute(
          this.auth.resetPassword(this.resetToken, password),
          () => {
            this.notifications.show('auth.passwordUpdated');
            void this.router.navigate(['/login']);
          },
          'reset',
        );
        break;
    }
  }

  private execute<T>(
    request: Observable<T>,
    success: (value: T) => void,
    context?: ErrorContext,
  ): void {
    this.working.set(true);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.working.set(false)),
      )
      .subscribe({
        next: success,
        error: (error: unknown) => {
          const field = applyFieldErrors(this.form, error, { newPassword: 'password' });
          if (field) this.focusField(field);
          const seconds = retryAfterSeconds(error);
          this.errorParams.set(seconds === null ? {} : { seconds });
          this.error.set(seconds === null ? errorKey(error, context) : 'errors.retryAfter');
        },
      });
  }

  private focusField(name: string): void {
    this.host.nativeElement
      .querySelector<HTMLInputElement>('input[formControlName="' + name + '"]')
      ?.focus();
  }
}
