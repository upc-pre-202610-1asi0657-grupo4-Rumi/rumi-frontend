import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';
import { loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { SeismicGateway } from '../application/seismic-gateway';
import { EventMap } from './event-map';
import { SeismicList } from './seismic-list';

@Component({
  selector: 'rumi-seismic-page',
  imports: [MatButtonModule, TranslatePipe, DataState, EventMap, SeismicList],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <h1>{{ 'seismic.title' | translate }}</h1>
      </header>
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
      @if (data.state(); as current) {
        @if (current.status === 'ready') {
          <rumi-seismic-list [data]="current.data" />
          @if (current.data.events.length) {
            <div class="surface-card">
              <h2>{{ 'seismic.map' | translate }}</h2>
              @if (mapOpen()) {
                <rumi-event-map [events]="current.data.events" />
                <a
                  href="https://www.openstreetmap.org/fixthemap"
                  target="_blank"
                  rel="noopener noreferrer"
                  >{{ 'seismic.reportMap' | translate }}</a
                >
              } @else {
                <div class="row-actions">
                  <button mat-stroked-button type="button" (click)="mapOpen.set(true)">
                    {{ 'seismic.openMap' | translate }}
                  </button>
                </div>
              }
            </div>
          }
        }
      }
    </section>
  `,
})
export class SeismicPage {
  private readonly api = inject(SeismicGateway);
  protected readonly mapOpen = signal(false);
  protected readonly data = loadResource(signal(true), () => this.api.recent());
}
