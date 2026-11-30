import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, map, of, throwError } from 'rxjs';
import { endpoint, gatewayError, inlineHttpErrors } from '../../../core/http/gateway';
import { AlertPhoneGateway } from '../application/alert-phone-gateway';
import { smsConsentVersion } from '../domain/alert-phone';

interface AlertPhoneResponse {
  maskedPhone: string;
}

function maskedNumber(response: AlertPhoneResponse): string {
  const phone = response?.maskedPhone;
  if (typeof phone !== 'string' || !/^\+51\*{6}[0-9]{3}$/.test(phone)) throw gatewayError(502);
  return phone;
}

@Injectable({ providedIn: 'root' })
export class HttpAlertPhoneGateway extends AlertPhoneGateway {
  private readonly http = inject(HttpClient);
  private readonly url = endpoint('/users/me/alert-phone');
  private readonly options = { context: new HttpContext().set(inlineHttpErrors, true) };

  override current() {
    return this.http.get<AlertPhoneResponse>(this.url, this.options).pipe(
      map(maskedNumber),
      catchError((error: unknown) =>
        error instanceof HttpErrorResponse && error.status === 404
          ? of(null)
          : throwError(() => error),
      ),
    );
  }

  override giveConsent(phone: string) {
    return this.http
      .put<AlertPhoneResponse>(
        this.url,
        { phone, smsConsent: true, consentVersion: smsConsentVersion },
        this.options,
      )
      .pipe(map(maskedNumber));
  }

  override withdraw() {
    return this.http.delete<void>(this.url, this.options);
  }
}
