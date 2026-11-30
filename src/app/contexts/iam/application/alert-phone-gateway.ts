import { Observable } from 'rxjs';

export abstract class AlertPhoneGateway {
  abstract current(): Observable<string | null>;
  abstract giveConsent(phone: string): Observable<string>;
  abstract withdraw(): Observable<void>;
}
