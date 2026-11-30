import { Observable } from 'rxjs';
import { PeriodEndChange, Subscription } from '../domain/billing';

export abstract class SubscriptionChanges {
  abstract schedule(
    subscriptionId: string,
    buildingId: string,
    change: PeriodEndChange,
  ): Observable<Subscription>;
}
