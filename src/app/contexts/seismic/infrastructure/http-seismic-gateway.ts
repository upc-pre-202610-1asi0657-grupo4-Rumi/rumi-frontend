import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { endpoint } from '../../../core/http/gateway';
import { SeismicGateway } from '../application/seismic-gateway';

interface SeismicEventDto {
  id: string;
  occurredAt: string;
  magnitude: { value: number; scale: string };
  epicenter: { latitude: number; longitude: number; description: string };
  source: string;
}

export function assembleSeismicEvents(events: SeismicEventDto[]) {
  return [...events]
    .sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt))
    .slice(0, 20)
    .map((event) => ({
      id: event.id,
      occurredAt: event.occurredAt,
      magnitude: event.magnitude.value,
      description: event.epicenter.description,
      latitude: event.epicenter.latitude,
      longitude: event.epicenter.longitude,
    }));
}

@Injectable({ providedIn: 'root' })
export class HttpSeismicGateway extends SeismicGateway {
  private readonly http = inject(HttpClient);
  override recent() {
    return this.http.get<SeismicEventDto[]>(endpoint('/seismic-events')).pipe(
      map((events) => ({
        events: assembleSeismicEvents(events),
        syncedAt: null,
      })),
    );
  }
}
