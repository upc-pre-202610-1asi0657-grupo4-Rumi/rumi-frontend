import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { map } from 'rxjs';
import { errorKey } from '../../../core/http/error-copy';
import { gatewayError } from '../../../core/http/gateway';
import { confirmDecision } from '../../../shared/presentation/decision-dialog';
import { PaymentGateway } from '../application/billing-gateway';

export function checkoutDestination(checkoutUrl: string, base: string, buildingId: string): URL {
  let url: URL;
  try {
    url = new URL(checkoutUrl, base);
  } catch {
    throw gatewayError(502);
  }

  const result = new URL('building/' + encodeURIComponent(buildingId) + '/billing/result', base);
  const provider = /(^|\.)mercadopago\.com(\.pe)?$/.test(url.hostname);
  const localResult = url.origin === result.origin && url.pathname === result.pathname;
  if (url.username || url.password || (!localResult && !(url.protocol === 'https:' && provider))) {
    throw gatewayError(502);
  }
  return url;
}

export function paymentFailure(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 404:
        return 'billing.subscriptionNotFound';
      case 409:
        return 'billing.paymentMismatch';
      case 422:
        return 'billing.unknownPayment';
      case 502:
        return 'billing.providerUnavailable';
    }
  }
  return errorKey(error);
}

@Injectable({ providedIn: 'root' })
export class CheckoutActions {
  private readonly payment = inject(PaymentGateway);
  private readonly document = inject(DOCUMENT);
  private readonly dialog = inject(MatDialog);
  readonly demo = this.payment.mode === 'demo';
  readonly title = this.demo ? 'billing.demoCheckout' : 'billing.checkout';

  confirm(title = this.title) {
    return confirmDecision(this.dialog, {
      title,
      description: this.demo ? 'billing.confirmDemo' : 'billing.confirmCheckout',
    });
  }

  prepare(buildingId: string, subscriptionId: string) {
    return this.payment
      .checkout(subscriptionId, buildingId)
      .pipe(
        map(({ checkoutUrl }) =>
          checkoutDestination(checkoutUrl, this.document.baseURI, buildingId),
        ),
      );
  }

  open(url: URL): void {
    window.location.assign(url.href);
  }
}
