import {
  Component,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import type { CircleMarker, LayerGroup, Map as LeafletMap } from 'leaflet';
import { Languages } from '../../../core/i18n/language';
import { SeismicEvent } from '../domain/seismic-event';
import { departmentLabel, hasEpicenter, magnitudeBand } from './seismic-display';

const markerColors = {
  low: '#527479',
  noticeable: '#167471',
  moderate: '#9c6204',
  high: '#ad4736',
};

interface MapState {
  leaflet: typeof import('leaflet');
  view: LeafletMap;
  layer: LayerGroup;
}

@Component({
  selector: 'rumi-event-map',
  imports: [TranslatePipe],
  template: `
    <div #map class="event-map" role="region" [attr.aria-label]="'seismic.map' | translate"></div>
    @if (failed()) {
      <p role="status">{{ 'seismic.mapUnavailable' | translate }}</p>
    }
  `,
})
export class EventMap {
  readonly events = input.required<SeismicEvent[]>();
  readonly selection = input<{ id: string } | null>(null);
  readonly eventSelected = output<SeismicEvent>();
  protected readonly failed = signal(false);

  private readonly translate = inject(TranslateService);
  private readonly languages = inject(Languages);
  private readonly mapHost = viewChild<ElementRef<HTMLElement>>('map');
  private readonly instance = signal<MapState | null>(null);
  private readonly markers = signal(new Map<string, CircleMarker>());

  constructor() {
    effect((cleanup) => {
      const host = this.mapHost()?.nativeElement;
      if (!host) return;
      this.loadStyles(host.ownerDocument);
      let view: LeafletMap | undefined;
      let disposed = false;

      void import('leaflet')
        .then((leaflet) => {
          if (disposed) return;
          view = leaflet
            .map(host, { scrollWheelZoom: false, zoomControl: false })
            .setView([-9.2, -75.1], 5);
          leaflet.control.zoom().addTo(view);
          leaflet
            .tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 18,
              referrerPolicy: 'origin',
              attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            })
            .addTo(view);
          this.instance.set({ leaflet, view, layer: leaflet.layerGroup().addTo(view) });
        })
        .catch(() => {
          if (!disposed) this.failed.set(true);
        });
      cleanup(() => {
        disposed = true;
        view?.remove();
      });
    });

    effect(() => {
      const state = this.instance();
      const events = this.events().filter(hasEpicenter);
      const locale = this.languages.locale();
      if (!state) return;
      const { leaflet, view, layer } = state;
      const host = view.getContainer();
      const document = host.ownerDocument;
      const zoomLabels = [
        ['.leaflet-control-zoom-in', 'seismic.zoomIn'],
        ['.leaflet-control-zoom-out', 'seismic.zoomOut'],
      ];
      for (const [selector, key] of zoomLabels) {
        const control = host.querySelector(selector);
        const label = this.translate.instant(key);
        control?.setAttribute('title', label);
        control?.setAttribute('aria-label', label);
      }

      layer.clearLayers();
      const markers = new Map<string, CircleMarker>();
      for (const event of events) {
        const color = markerColors[magnitudeBand(event.magnitude)];
        const ref = event.description || this.translate.instant('seismic.unreported');
        const marker = leaflet
          .circleMarker([event.latitude, event.longitude], {
            radius: Math.max(6, event.magnitude * 2.1),
            color: '#fff',
            weight: 1.5,
            fillColor: color,
            fillOpacity: 0.88,
          })
          .addTo(layer);
        marker.bindPopup(this.popup(document, event, ref, locale), { autoPan: false });
        marker.on('click', () => this.eventSelected.emit(event));
        const element = marker.getElement();
        element?.setAttribute('tabindex', '0');
        element?.setAttribute('role', 'button');
        element?.setAttribute('aria-label', (event.code ? event.code + ' · ' : '') + ref);
        element?.addEventListener('keydown', (key) => {
          if (key instanceof KeyboardEvent && (key.key === 'Enter' || key.key === ' ')) {
            key.preventDefault();
            key.stopPropagation();
            this.eventSelected.emit(event);
          }
        });
        markers.set(event.id, marker);
      }
      if (events.length) {
        view.fitBounds(
          leaflet.latLngBounds(events.map((event) => [event.latitude, event.longitude])),
          {
            maxZoom: 7,
            padding: [24, 24],
          },
        );
      }
      this.markers.set(markers);
    });

    effect(() => {
      const state = this.instance();
      const markers = this.markers();
      const selected = this.selection();
      for (const [id, marker] of markers) {
        const active = id === selected?.id;
        marker.setStyle({ color: active ? '#202829' : '#fff', weight: active ? 3 : 1.5 });
        marker.getElement()?.setAttribute('aria-pressed', String(active));
      }
      const marker = selected && markers.get(selected.id);
      if (state && marker) {
        marker.bringToFront();
        state.view.panTo(marker.getLatLng(), { animate: false });
        marker.openPopup();
      }
    });
  }

  private popup(
    document: Document,
    event: SeismicEvent,
    reference: string,
    locale: string,
  ): HTMLElement {
    const summary = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = event.code ? event.code + ' · ' + reference : reference;
    const details = document.createElement('div');
    const magnitude = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(event.magnitude);
    details.textContent = [
      this.translate.instant('seismic.magnitude') +
        ' ' +
        magnitude +
        ' ' +
        (event.magnitudeScale || 'M'),
      this.translate.instant(departmentLabel(event)),
      event.depthKm === undefined
        ? null
        : this.translate.instant('seismic.depth') + ' ' + event.depthKm + ' km',
    ]
      .filter(Boolean)
      .join(' · ');
    const time = document.createElement('time');
    time.dateTime = event.occurredAt;
    time.textContent =
      new Intl.DateTimeFormat(locale, {
        timeZone: 'America/Lima',
        dateStyle: 'short',
        timeStyle: 'short',
        hourCycle: 'h23',
      }).format(new Date(event.occurredAt)) +
      ' ' +
      this.translate.instant('common.limaTime');
    summary.append(title, details, time);
    return summary;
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
