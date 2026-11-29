import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { endpoint, inlineHttpErrors } from '../../../core/http/gateway';
import { PaymentGateway } from '../application/billing-gateway';
import { Checkout, PaymentConfirmation } from '../domain/billing';
import { assemblePayment, assembleSubscription } from './billing-assembler';

@Injectable({ providedIn: 'root' })
export class HttpPaymentGateway extends PaymentGateway {
  private readonly http = inject(HttpClient);
  readonly mode = 'external';

  override checkout(subscriptionId: string) {
    return this.http.post<Checkout>(this.path(subscriptionId), null, {
      context: new HttpContext().set(inlineHttpErrors, true),
    });
  }

  override confirm(subscriptionId: string, paymentId: string) {
    return this.http
      .post<PaymentConfirmation>(
        this.path(subscriptionId) + '/confirm',
        { paymentId },
        {
          observe: 'response',
          context: new HttpContext().set(inlineHttpErrors, true),
        },
      )
      .pipe(
        map(({ body, status }) => {
          if (
            !body ||
            (status === 202
              ? body.status !== 'PENDING' || body.payment !== null
              : status !== 200 || !body.payment || body.status !== body.payment.status)
          )
            throw new Error('Invalid payment confirmation response');

          return {
            status: body.status,
            payment: body.payment ? assemblePayment(body.payment) : null,
            subscription: assembleSubscription(body.subscription),
          };
        }),
      );
  }

  private path(subscriptionId: string): string {
    return endpoint('/subscriptions/') + encodeURIComponent(subscriptionId) + '/checkout';
  }
}
