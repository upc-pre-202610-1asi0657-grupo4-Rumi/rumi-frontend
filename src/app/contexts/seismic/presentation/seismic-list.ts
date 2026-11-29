import { DecimalPipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Languages } from '../../../core/i18n/language';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { RecentEvents } from '../domain/seismic-event';

@Component({
  selector: 'rumi-seismic-list',
  imports: [DecimalPipe, LimaTime, TranslatePipe],
  template: `
    <section class="surface-card">
      <h2>{{ 'seismic.title' | translate }}</h2>
      @if (data().feed) {
        <p class="muted">{{ 'seismic.information' | translate }}</p>
      }
      @if (data().stale) {
        <p class="status-note" role="status">
          {{ 'seismic.stale' | translate }}
          @if (data().syncedAt; as last) {
            {{ 'seismic.sync' | translate }} <rumi-lima-time [value]="last" />
          } @else {
            {{ 'seismic.syncUnavailable' | translate }}
          }
        </p>
      } @else if (data().syncedAt; as last) {
        <p class="muted">{{ 'seismic.sync' | translate }} <rumi-lima-time [value]="last" /></p>
      } @else {
        <p class="muted">{{ 'seismic.syncUnavailable' | translate }}</p>
      }
      @if (data().events.length === 0) {
        <p>{{ 'seismic.empty' | translate }}</p>
      }
      <ul class="data-list">
        @for (event of data().events; track event.id) {
          <li class="stack">
            <strong>{{ event.code ? event.code + ' · ' : '' }}{{ event.description }}</strong>
            <span
              >{{ 'seismic.magnitude' | translate }}
              {{ event.magnitude | number: '1.1-1' : languages.locale() }}</span
            >
            @if (event.department) {
              <span>{{ event.department }}</span>
            }
            @if (event.depthKm !== undefined) {
              <span
                >{{ 'seismic.depth' | translate }}
                {{ event.depthKm | number: '1.0-1' : languages.locale() }} km</span
              >
            }
            <rumi-lima-time [value]="event.occurredAt" />
          </li>
        }
      </ul>
    </section>
  `,
})
export class SeismicList {
  readonly data = input.required<RecentEvents>();
  protected readonly languages = inject(Languages);
}
