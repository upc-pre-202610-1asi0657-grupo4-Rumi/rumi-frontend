import { Component, ElementRef, effect, inject, input, viewChild } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { circleMarker, control, latLngBounds, map, tileLayer } from 'leaflet';
import { Languages } from '../../../core/i18n/language';
import { SeismicEvent } from '../domain/seismic-event';

@Component({
  selector: 'rumi-event-map',
  imports: [TranslatePipe],
  template:
    '<div #map class="event-map" role="region" [attr.aria-label]="\'seismic.map\' | translate"></div>',
})
export class EventMap {
  readonly events = input.required<SeismicEvent[]>();
  private readonly translate = inject(TranslateService);
  private readonly languages = inject(Languages);
  private readonly mapHost = viewChild<ElementRef<HTMLElement>>('map');

  constructor() {
    effect((cleanup) => {
      const host = this.mapHost()?.nativeElement;
      if (!host) return;
      const events = this.events().filter(
        (event) => Number.isFinite(event.latitude) && Number.isFinite(event.longitude),
      );
      this.languages.current();
      const view = map(host, { scrollWheelZoom: false, zoomControl: false }).setView(
        [-9.2, -75.1],
        5,
      );
      control
        .zoom({
          zoomInTitle: this.translate.instant('seismic.zoomIn'),
          zoomOutTitle: this.translate.instant('seismic.zoomOut'),
        })
        .addTo(view);
      tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        referrerPolicy: 'origin',
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(view);
      for (const event of events) {
        const description = document.createElement('span');
        description.textContent = event.description;
        circleMarker([event.latitude, event.longitude], { color: '#124b4d', fillOpacity: 0.85 })
          .bindTooltip(description)
          .addTo(view);
      }
      if (events.length)
        view.fitBounds(latLngBounds(events.map((event) => [event.latitude, event.longitude])), {
          maxZoom: 7,
          padding: [20, 20],
        });
      cleanup(() => view.remove());
    });
  }
}
