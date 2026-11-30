import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';
import { TimeoutError } from 'rxjs';
import { errorKey } from '../../../core/http/error-copy';
import { environment } from '../../../../environments/environment';
import { actionState } from '../../../core/http/resource';
import { AuthFacade } from '../application/auth-facade';
import { PushNotifications } from '../application/push-notifications';
import { EmergencySmsSettings } from './emergency-sms-settings';

@Component({
  selector: 'rumi-resident-profile',
  imports: [EmergencySmsSettings, MatButtonModule, TranslatePipe],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <h1>{{ 'profile.title' | translate }}</h1>
      </header>
      <article class="surface-card">
        <h2>{{ 'profile.account' | translate }}</h2>
        <p>{{ 'auth.email' | translate }} · {{ auth.session()?.email }}</p>
        <p>
          {{
            (auth.session()?.role === 'ADMINISTRATOR'
              ? 'profile.administrator'
              : 'profile.resident'
            ) | translate
          }}
        </p>
      </article>
      <article class="surface-card">
        <h2>{{ 'profile.notifications' | translate }}</h2>
        <p>{{ (demo ? 'profile.pushPending' : 'profile.pushDescription') | translate }}</p>
        <button mat-stroked-button type="button" [disabled]="task.running()" (click)="request()">
          {{ (demo ? 'profile.permission' : 'profile.enablePush') | translate }}
        </button>
        @if (status(); as value) {
          <p role="status">
            {{
              (value === 'granted' && !demo ? 'profile.pushRegistered' : 'profile.push.' + value)
                | translate
            }}
          </p>
        }
        @if (task.failure()) {
          <p role="alert">{{ task.failure() | translate }}</p>
        }
      </article>
      <rumi-emergency-sms-settings />
    </section>
  `,
})
export class ResidentProfile {
  protected readonly auth = inject(AuthFacade);
  protected readonly demo = environment.useMocks;
  private readonly push = inject(PushNotifications);
  protected readonly task = actionState();
  protected readonly status = signal<NotificationPermission | 'unavailable' | null>(null);

  protected request(): void {
    this.status.set(null);
    this.task.run(
      () => this.push.requestPermission(),
      (status) => this.status.set(status),
      (failure) => (failure instanceof TimeoutError ? 'profile.pushTimeout' : errorKey(failure)),
    );
  }
}
