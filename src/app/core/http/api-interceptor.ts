import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, defer, finalize, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SessionStore } from '../auth/session-store';
import { inlineHttpErrors } from './gateway';
import { errorKey, retryAfterSeconds } from './error-copy';
import { LoadingService } from './loading-service';
import { Notifications } from '../../shared/presentation/notifications';

export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  const base = environment.apiBaseUrl;
  if (!request.url.startsWith(base + '/')) return next(request);

  const loading = inject(LoadingService);
  const sessions = inject(SessionStore);
  const router = inject(Router);
  const notifications = inject(Notifications);
  const inline = request.context.get(inlineHttpErrors);
  const publicAuth = request.url.startsWith(base + '/authentication/');
  const requestSession = sessions.session();
  const token = publicAuth ? null : sessions.current()?.token;
  const authorized = token
    ? request.clone({ setHeaders: { Authorization: 'Bearer ' + token } })
    : request;

  return defer(() => {
    loading.begin();
    return next(authorized);
  }).pipe(
    catchError((error: unknown) => {
      if (!publicAuth && error instanceof HttpErrorResponse) {
        const expired = error.status === 401 && sessions.session()?.token === requestSession?.token;
        if (expired) {
          sessions.set(null);
          notifications.show('errors.sessionExpired');
          void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        } else if (error.status === 403 && !inline) {
          notifications.show('errors.forbidden');
          void router.navigate(['/403']);
        } else if (error.status !== 401 && !inline) {
          const seconds = retryAfterSeconds(error);
          if (seconds === null) notifications.show(errorKey(error));
          else notifications.show('errors.retryAfter', { seconds });
        }
      }
      return throwError(() => error);
    }),
    finalize(() => loading.end()),
  );
};
