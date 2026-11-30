import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { RecentEvents } from '../domain/seismic-event';
import { SeismicMagnitude } from './seismic-display';

@Component({
  selector: 'rumi-seismic-list',
  imports: [LimaTime, RouterLink, SeismicMagnitude, TranslatePipe],
  template: `
    <section class="surface-card" aria-labelledby="overview-seismic-title">
      <div class="preview-heading">
        <h2 id="overview-seismic-title">{{ 'seismic.title' | translate }}</h2>
        <a [routerLink]="destination()">{{ 'seismic.viewAll' | translate }}</a>
      </div>
      @if (data().stale) {
        <p class="status-note" role="status">
          {{ (data().syncedAt ? 'seismic.staleWithSync' : 'seismic.stale') | translate }}
          @if (data().syncedAt; as last) {
            <rumi-lima-time [value]="last" />
          }
        </p>
      } @else if (data().syncedAt; as last) {
        <p class="muted preview-sync">
          {{ 'seismic.sync' | translate }} <rumi-lima-time [value]="last" />
        </p>
      }
      @if (!preview().length) {
        <p>{{ 'seismic.empty' | translate }}</p>
      } @else {
        <ul class="data-list preview-events">
          @for (event of preview(); track event.id) {
            <li>
              <div class="preview-event-heading">
                <strong>{{ event.code || '—' }}</strong>
                <rumi-seismic-magnitude [event]="event" />
              </div>
              <p>{{ event.description || ('seismic.unreported' | translate) }}</p>
              <rumi-lima-time [value]="event.occurredAt" />
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .preview-heading,
    .preview-event-heading {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 0.25rem 0.7rem;
    }
    .preview-heading a {
      font-weight: 700;
      font-size: 0.85rem;
    }
    .preview-sync,
    .preview-events rumi-lima-time {
      font-size: 0.8rem;
      color: var(--muted);
    }
    .preview-events li {
      padding-block: 0.45rem;
    }
    .preview-events p {
      margin: 0.15rem 0;
      font-size: 0.9rem;
    }
  `,
})
export class SeismicList {
  readonly data = input.required<RecentEvents>();
  readonly destination = input.required<string[]>();
  protected readonly preview = computed(() => this.data().events.slice(0, 3));
}
