import { isPlatformRole } from '../domain/auth';
import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, Injector, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { defer, firstValueFrom, from, timeout } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SessionStore } from '../../../core/auth/session-store';
import { endpoint, inlineHttpErrors } from '../../../core/http/gateway';
import { Notifications } from '../../../shared/presentation/notifications';
import { PushNotifications, PushPermission } from '../application/push-notifications';
import { DeviceTokenDto, assembleWebDevice, pushAlertContext } from './device-token';

type FirebaseMessaging = typeof import('firebase/messaging');
type Messaging = import('firebase/messaging').Messaging;

@Injectable({ providedIn: 'root' })
export class FirebasePushNotifications extends PushNotifications {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly notifications = inject(Notifications);
  private readonly injector = inject(Injector);
  private readonly permissionChanged = signal(0);
  private readonly account = computed(() => this.session.session()?.userId);
  private client: Promise<{ sdk: FirebaseMessaging; messaging: Messaging } | null> | undefined;

  override start(): void {
    effect(
      (cleanup) => {
        const account = this.account();
        this.permissionChanged();
        if (!account || !this.supportsPush() || Notification.permission !== 'granted') return;
        let disposed = false;
        let unsubscribe: (() => void) | undefined;
        void this.loadClient()
          .then((client) => {
            if (disposed || !client) return;
            unsubscribe = client.sdk.onMessage(client.messaging, (payload) => {
              const session = this.session.current();
              const alert = pushAlertContext(payload.data);
              if (
                session?.userId !== account ||
                !alert ||
                !session.buildingIds.includes(alert.buildingId)
              )
                return;
              const message = [
                payload.notification?.title?.trim(),
                payload.notification?.body?.trim(),
              ]
                .filter(Boolean)
                .join(' ');
              this.notifications.showText(
                message || this.translate.instant('profile.pushAlert'),
                {
                  label: 'alerts.details',
                  run: () => {
                    void this.router.navigate(['/alerts', alert.alertId]);
                  },
                },
                alert.severity === 'CRITICAL' ? 'assertive' : 'polite',
              );
            });
          })
          .catch(() => undefined);
        cleanup(() => {
          disposed = true;
          unsubscribe?.();
        });
      },
      { injector: this.injector },
    );
  }

  override requestPermission() {
    return defer(() => this.activate());
  }

  private async activate(): Promise<PushPermission> {
    const actor = this.session.current();
    if (!actor || isPlatformRole(actor.role) || !this.supportsPush()) return 'unavailable';
    const permission =
      Notification.permission === 'default'
        ? await Notification.requestPermission()
        : Notification.permission;
    if (permission !== 'granted') return permission;
    const token = await firstValueFrom(from(this.firebaseToken()).pipe(timeout(15_000)));
    if (!token || this.session.current()?.userId !== actor.userId) return 'unavailable';

    const response = await firstValueFrom(
      this.http.post<DeviceTokenDto>(
        endpoint('/device-tokens'),
        {
          token,
          platform: 'WEB',
        },
        { context: new HttpContext().set(inlineHttpErrors, true), timeout: 15_000 },
      ),
    );
    assembleWebDevice(response);
    this.permissionChanged.update((revision) => revision + 1);
    return 'granted';
  }

  private async firebaseToken(): Promise<string | null> {
    const client = await this.loadClient();
    if (!client) return null;

    const worker = new URL('firebase-messaging-sw.js', this.document.baseURI);
    worker.searchParams.set('firebase', JSON.stringify(environment.firebase));
    await navigator.serviceWorker.register(worker.href);
    const registration = await navigator.serviceWorker.ready;
    return client.sdk.getToken(client.messaging, {
      vapidKey: environment.firebaseVapidKey,
      serviceWorkerRegistration: registration,
    });
  }

  private supportsPush(): boolean {
    return (
      globalThis.isSecureContext &&
      typeof Notification !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window
    );
  }

  private loadClient() {
    this.client ??= Promise.all([import('firebase/app'), import('firebase/messaging')])
      .then(async ([firebase, sdk]) => {
        if (!(await sdk.isSupported())) return null;
        const existing = firebase.getApps().find((app) => app.name === 'rumi-push');
        const app = existing ?? firebase.initializeApp(environment.firebase, 'rumi-push');
        return { sdk, messaging: sdk.getMessaging(app) };
      })
      .catch((error: unknown) => {
        this.client = undefined;
        throw error;
      });
    return this.client;
  }
}
