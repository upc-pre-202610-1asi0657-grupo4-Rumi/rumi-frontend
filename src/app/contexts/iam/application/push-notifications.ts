import { Injectable } from '@angular/core';
import { Observable, defer, of } from 'rxjs';

export type PushPermission = NotificationPermission | 'unavailable';

export abstract class PushNotifications {
  start(): void {
    /* The mock only supports the browser permission prompt. */
  }
  abstract requestPermission(): Observable<PushPermission>;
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
