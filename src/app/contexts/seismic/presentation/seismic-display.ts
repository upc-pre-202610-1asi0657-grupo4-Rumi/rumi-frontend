import { DecimalPipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Languages } from '../../../core/i18n/language';
import { SeismicEvent } from '../domain/seismic-event';

export function magnitudeBand(value: number): 'low' | 'noticeable' | 'moderate' | 'high' {
  if (value >= 6) return 'high';
  if (value >= 5) return 'moderate';
  return value >= 4 ? 'noticeable' : 'low';
}

export function depthLabel(value: string | undefined): string {
  switch (value?.toLowerCase()) {
    case 'superficial':
      return 'seismic.shallow';
    case 'intermedio':
      return 'seismic.intermediate';
    case 'profundo':
      return 'seismic.deep';
    default:
      return value ?? '';
  }
}

export function departmentLabel(event: SeismicEvent): string {
  const department = event.department || event.region;
  return /^oc[eé]ano$/i.test(department ?? '')
    ? 'seismic.ocean'
    : department || 'seismic.unreported';
}

export function hasEpicenter(
  event: SeismicEvent,
): event is SeismicEvent & { latitude: number; longitude: number } {
  return Number.isFinite(event.latitude) && Number.isFinite(event.longitude);
}

@Component({
  selector: 'rumi-seismic-magnitude',
  imports: [DecimalPipe, TranslatePipe],
  host: { '[attr.data-band]': 'band(event().magnitude)' },
  template: `
    <span class="sr-only">{{ 'seismic.magnitude' | translate }}</span>
    <strong>{{ event().magnitude | number: '1.1-1' : languages.locale() }}</strong>
    <span>{{ event().magnitudeScale || 'M' }}</span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: baseline;
      gap: 0.25em;
      padding: 0.25em 0.48em;
      border-radius: 0.5rem;
      white-space: nowrap;
      line-height: 1.2;
      background: #eef1f2;
      color: #34484b;
    }
    :host([data-band='noticeable']) {
      background: #ddf0ec;
      color: #124b4d;
    }
    :host([data-band='moderate']) {
      background: #f9efd7;
      color: #73510a;
    }
    :host([data-band='high']) {
      background: #f9e8e3;
      color: #8d382e;
    }
    strong {
      font-size: 1.2em;
      font-variant-numeric: tabular-nums;
    }
    span:not(.sr-only) {
      font-size: 0.72em;
      font-weight: 750;
    }
  `,
})
export class SeismicMagnitude {
  readonly event = input.required<SeismicEvent>();
  protected readonly band = magnitudeBand;
  protected readonly languages = inject(Languages);
}
