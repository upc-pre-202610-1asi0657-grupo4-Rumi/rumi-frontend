import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { errorKey, retryAfterSeconds } from './error-copy';
import { applyFieldErrors } from './field-errors';

describe('gateway errors', () => {
  it('maps the problem status and keeps backend prose out of the form', () => {
    const form = new FormGroup({ password: new FormControl('A sample password') });
    const problem = new HttpErrorResponse({
      status: 400,
      error: {
        errors: [
          { field: 'newPassword', message: 'English validation text' },
          { field: '__proto__' },
        ],
      },
    });
    expect(applyFieldErrors(form, problem, { newPassword: 'password' })).toBe('password');
    expect(form.controls.password.errors).toEqual({ server: true });
    expect(form.controls.password.touched).toBe(true);
    form.controls.password.setValue('A revised password');
    expect(form.valid).toBe(true);
    expect(errorKey(new HttpErrorResponse({ status: 404 }), 'alert')).toBe('alerts.notFound');
    expect(errorKey(new HttpErrorResponse({ status: 410 }))).toBe('errors.expired');
  });

  it.each([
    [401, 'The credentials are invalid.', 'errors.credentials'],
    [403, 'This account is suspended. Contact the support of Rumi.', 'errors.accountSuspended'],
    [403, 'The access of this account has ended.', 'errors.supportExpired'],
    [403, 'Another forbidden operation.', 'errors.forbidden'],
  ])('distinguishes sign-in failures for HTTP %s with %s', (status, detail, expected) => {
    expect(errorKey(new HttpErrorResponse({ status, error: { detail } }), 'login')).toBe(expected);
  });

  it('parses both Retry-After formats on 503', () => {
    const unavailable = (value: string) =>
      new HttpErrorResponse({ status: 503, headers: new HttpHeaders({ 'Retry-After': value }) });
    expect(retryAfterSeconds(unavailable('15'))).toBe(15);
    expect(
      retryAfterSeconds(
        unavailable('Sat, 28 Nov 2026 10:00:05 GMT'),
        Date.parse('2026-11-28T10:00:00Z'),
      ),
    ).toBe(5);
    expect(retryAfterSeconds(unavailable('invalid'))).toBeNull();
  });
});
