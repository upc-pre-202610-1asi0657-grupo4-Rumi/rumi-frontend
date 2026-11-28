import { HttpErrorResponse } from '@angular/common/http';

export function errorKey(error: unknown, context?: 'login' | 'register' | 'reset'): string {
  if (!(error instanceof HttpErrorResponse)) return 'errors.unexpected';

  switch (error.status) {
    case 0:
      return 'errors.connection';
    case 400:
      return context === 'reset' ? 'errors.resetLink' : 'errors.invalidData';
    case 401:
      return context === 'login' ? 'errors.credentials' : 'errors.sessionExpired';
    case 403:
      return 'errors.forbidden';
    case 409:
      return context === 'register' ? 'errors.emailInUse' : 'errors.conflict';
    case 429:
      return 'errors.tryLater';
    default:
      return 'errors.unexpected';
  }
}
