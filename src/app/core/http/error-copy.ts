import { HttpErrorResponse } from '@angular/common/http';

export type ErrorContext = 'login' | 'register' | 'reset' | 'alert' | 'subscription';

export function hasProblemDetail(error: unknown, detail: string): boolean {
  return error instanceof HttpErrorResponse && error.error?.detail === detail;
}

export function sessionCheckUnavailable(error: HttpErrorResponse): boolean {
  return (
    error.status === 503 &&
    hasProblemDetail(error, 'The session cannot be checked right now. Try again in a moment.')
  );
}

export function errorKey(error: unknown, context?: ErrorContext): string {
  if (!(error instanceof HttpErrorResponse)) return 'errors.unexpected';

  switch (error.status) {
    case 0:
      return 'errors.connection';
    case 400:
      return context === 'reset' ? 'errors.resetLink' : 'errors.invalidData';
    case 401:
      return context === 'login' ? 'errors.credentials' : 'errors.sessionExpired';
    case 403:
      if (context === 'login') {
        if (hasProblemDetail(error, 'This account is suspended. Contact the support of Rumi.')) {
          return 'errors.accountSuspended';
        }
        if (hasProblemDetail(error, 'The access of this account has ended.')) {
          return 'errors.supportExpired';
        }
      }
      return 'errors.forbidden';
    case 404:
      return context === 'alert' ? 'alerts.notFound' : 'errors.notFound';
    case 409:
      if (context === 'register') return 'errors.emailInUse';
      return context === 'subscription' ? 'billing.existingSubscription' : 'errors.conflict';
    case 410:
      return 'errors.expired';
    case 429:
      return 'errors.tryLater';
    case 503:
      return 'errors.unavailable';
    default:
      return 'errors.unexpected';
  }
}

export function retryAfterSeconds(error: unknown, now = Date.now()): number | null {
  if (!(error instanceof HttpErrorResponse) || error.status !== 503) return null;
  const value = error.headers.get('Retry-After')?.trim();
  if (!value) return null;
  const delay = /^\d+$/.test(value) ? Number(value) : Math.ceil((Date.parse(value) - now) / 1000);
  return Number.isSafeInteger(delay) ? Math.max(0, delay) : null;
}
