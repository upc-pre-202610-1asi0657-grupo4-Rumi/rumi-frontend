import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { endpoint } from '../../../core/http/gateway';
import { PaymentGateway } from '../application/billing-gateway';
import { Checkout, PaymentConfirmation } from '../domain/billing';
import { assemblePayment, assembleSubscription } from './billing-assembler';
import { BillingAccess } from './billing-access';

@Injectable({ providedIn: 'root' })
export class HttpPaymentGateway extends PaymentGateway {
  private readonly http = inject(HttpClient);
  private readonly access = inject(BillingAccess);
  readonly mode = 'external';

  override checkout(subscriptionId: string, buildingId: string) {
    return this.access.request(buildingId, (context) =>
      this.http.post<Checkout>(this.path(subscriptionId), null, { context }),
    );
  }

  override confirm(subscriptionId: string, paymentId: string, buildingId: string) {
    return this.access
      .request(buildingId, (context) =>
        this.http.post<PaymentConfirmation>(
          this.path(subscriptionId) + '/confirm',
          { paymentId },
          { observe: 'response', context },
        ),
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
