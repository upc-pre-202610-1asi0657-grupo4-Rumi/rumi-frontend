import { Injectable, inject } from '@angular/core';
import { defer, of } from 'rxjs';
import { DemoRecords } from '../../../core/config/demo-records';
import { gatewayError } from '../../../core/http/gateway';
import { AuthFacade } from '../application/auth-facade';
import { AlertPhoneGateway } from '../application/alert-phone-gateway';
import { peruvianMobile } from '../domain/alert-phone';

@Injectable({ providedIn: 'root' })
export class MockAlertPhoneGateway extends AlertPhoneGateway {
  private readonly records = inject(DemoRecords);
  private readonly auth = inject(AuthFacade);

  override current() {
    return defer(() => of(this.records.read<string | null>(this.key(), null)));
  }

  override giveConsent(phone: string) {
    return defer(() => {
      if (!peruvianMobile.test(phone)) throw gatewayError(400);
      const maskedPhone = '+51******' + phone.slice(-3);
      this.records.write(this.key(), maskedPhone);
      return of(maskedPhone);
    });
  }

  override withdraw() {
    return defer(() => {
      this.records.write(this.key(), null);
      return of(undefined);
    });
  }

  private key(): string {
    const userId = this.auth.session()?.userId;
    if (!userId) throw gatewayError(401);
    return 'alert-phone.' + userId;
  }
}
