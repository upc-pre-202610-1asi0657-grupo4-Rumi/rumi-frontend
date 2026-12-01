import { HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, defer, switchMap, throwError } from 'rxjs';
import { inlineHttpErrors } from '../../../core/http/gateway';
import { RecentBuildingRegistration } from '../../building-management/application/recent-building-registration';
import { AuthFacade } from '../../iam/application/auth-facade';

@Injectable({ providedIn: 'root' })
export class BillingAccess {
  private readonly registrations = inject(RecentBuildingRegistration);
  private readonly auth = inject(AuthFacade);

  request<T>(buildingId: string, send: (context: HttpContext) => Observable<T>): Observable<T> {
    const sendInline = () => send(new HttpContext().set(inlineHttpErrors, true));
    return defer(sendInline).pipe(
      catchError((failure: unknown) => {
        if (
          !(failure instanceof HttpErrorResponse) ||
          failure.status !== 404 ||
          !this.registrations.takeRetryFor(buildingId)
        ) {
          return throwError(() => failure);
        }

        return this.auth
          .reissueToken()
          .pipe(
            switchMap((session) =>
              session?.role === 'ADMINISTRATOR' && session.buildingIds.includes(buildingId)
                ? sendInline()
                : throwError(() => failure),
            ),
          );
      }),
    );
  }
}
