import { Injectable } from '@angular/core';
import { Observable, defer, of } from 'rxjs';

export abstract class PushNotifications {
  abstract requestPermission(): Observable<NotificationPermission | 'unavailable'>;
}

@Injectable({ providedIn: 'root' })
export class BrowserPushNotifications extends PushNotifications {
  override requestPermission() {
    return defer(() =>
      typeof Notification === 'undefined'
        ? of('unavailable' as const)
        : Notification.requestPermission(),
    );
  }
}
