import { Component, ElementRef, effect, inject, input, signal, viewChild } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import type { Map } from 'leaflet';
import { Languages } from '../../../core/i18n/language';
import { SeismicEvent } from '../domain/seismic-event';

@Component({
  selector: 'rumi-event-map',
  imports: [TranslatePipe],
  template: `
    <div #map class="event-map" role="region" [attr.aria-label]="'seismic.map' | translate"></div>
    @if (failed()) {
      <p role="status">{{ 'errors.connection' | translate }}</p>
    }
  `,
})
export class EventMap {
  readonly events = input.required<SeismicEvent[]>();
  private readonly translate = inject(TranslateService);
  private readonly languages = inject(Languages);
  private readonly mapHost = viewChild<ElementRef<HTMLElement>>('map');
  protected readonly failed = signal(false);

  constructor() {
    effect((cleanup) => {
      const host = this.mapHost()?.nativeElement;
      if (!host) return;
      this.loadStyles(host.ownerDocument);
      const events = this.events().filter(
        (event) => Number.isFinite(event.latitude) && Number.isFinite(event.longitude),
      );
      this.languages.current();
      const zoomInTitle = this.translate.instant('seismic.zoomIn');
      const zoomOutTitle = this.translate.instant('seismic.zoomOut');
      this.failed.set(false);
      let disposed = false;
      let view: Map | undefined;
      void import('leaflet')
        .then(({ map, control, tileLayer, circleMarker, latLngBounds }) => {
          if (disposed) return;
          view = map(host, { scrollWheelZoom: false, zoomControl: false }).setView(
            [-9.2, -75.1],
            5,
          );
          control.zoom({ zoomInTitle, zoomOutTitle }).addTo(view);
          tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 18,
            referrerPolicy: 'origin',
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          }).addTo(view);
          for (const event of events) {
            const description = host.ownerDocument.createElement('span');
            description.textContent = event.description;
            circleMarker([event.latitude, event.longitude], { color: '#124b4d', fillOpacity: 0.85 })
              .bindTooltip(description)
              .addTo(view);
          }
          if (events.length) {
            view.fitBounds(latLngBounds(events.map((event) => [event.latitude, event.longitude])), {
              maxZoom: 7,
              padding: [20, 20],
            });
          }
        })
        .catch(() => {
          if (!disposed) this.failed.set(true);
        });
      cleanup(() => {
        disposed = true;
        view?.remove();
      });
    });
  }

  private loadStyles(document: Document): void {
    if (document.getElementById('leaflet-styles')) return;
    const link = document.createElement('link');
    link.id = 'leaflet-styles';
    link.rel = 'stylesheet';
    link.href = new URL('assets/leaflet/leaflet.css', document.baseURI).href;
    document.head.append(link);
  }
}
