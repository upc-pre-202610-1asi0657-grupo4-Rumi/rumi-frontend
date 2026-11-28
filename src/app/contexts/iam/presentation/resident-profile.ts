import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';
import { actionState } from '../../../core/http/resource';
import { AuthFacade } from '../application/auth-facade';
import { PushNotifications } from '../application/push-notifications';

@Component({
  selector: 'rumi-resident-profile',
  imports: [MatButtonModule, TranslatePipe],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <h1>{{ 'profile.title' | translate }}</h1>
      </header>
      <article class="surface-card">
        <h2>{{ 'profile.account' | translate }}</h2>
        <p>{{ 'auth.email' | translate }} · {{ auth.session()?.email }}</p>
        <p>{{ 'profile.resident' | translate }}</p>
      </article>
      <article class="surface-card">
        <h2>{{ 'profile.notifications' | translate }}</h2>
        <p>{{ 'profile.pushPending' | translate }}</p>
        <button mat-stroked-button type="button" [disabled]="task.running()" (click)="request()">
          {{ 'profile.permission' | translate }}
        </button>
        @if (status(); as value) {
          <p role="status">{{ 'profile.push.' + value | translate }}</p>
        }
        @if (task.failure()) {
          <p role="alert">{{ task.failure() | translate }}</p>
        }
      </article>
    </section>
  `,
})
export class ResidentProfile {
  protected readonly auth = inject(AuthFacade);
  private readonly push = inject(PushNotifications);
  protected readonly task = actionState();
  protected readonly status = signal<NotificationPermission | 'unavailable' | null>(null);

  protected request(): void {
    this.task.run(
      () => this.push.requestPermission(),
      (status) => this.status.set(status),
    );
  }
}
