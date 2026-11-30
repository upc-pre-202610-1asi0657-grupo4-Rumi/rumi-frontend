import { isPlatformRole } from '../../iam/domain/auth';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { map, tap } from 'rxjs';
import { SessionStore } from '../../../core/auth/session-store';
import { errorKey } from '../../../core/http/error-copy';
import { loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { AlertGateway } from '../application/alert-gateway';

@Component({
  selector: 'rumi-alert-link-page',
  imports: [DataState, TranslatePipe],
  template: `
    <main id="main-content" tabindex="-1" class="status-content">
      <h1>{{ 'alerts.details' | translate }}</h1>
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
    </main>
  `,
})
export class AlertLinkPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sessions = inject(SessionStore);
  private readonly api = inject(AlertGateway);
  private readonly id = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('alertId') ?? '')),
    { requireSync: true },
  );
  protected readonly data = loadResource(
    this.id,
    (id) =>
      this.api.details(id).pipe(
        tap((alert) => {
          const session = this.sessions.current();
          if (
            !session ||
            isPlatformRole(session.role) ||
            !session.buildingIds.includes(alert.buildingId)
          ) {
            void this.router.navigate(['/403'], { replaceUrl: true });
            return;
          }
          const root = session.role === 'ADMINISTRATOR' ? '/building' : '/resident';
          void this.router.navigate([root, alert.buildingId, 'alerts', alert.id], {
            replaceUrl: true,
          });
        }),
      ),
    (error) => errorKey(error, 'alert'),
  );
}
