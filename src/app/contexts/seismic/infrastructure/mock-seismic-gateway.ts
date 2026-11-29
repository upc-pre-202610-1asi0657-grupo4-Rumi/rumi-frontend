import { Injectable } from '@angular/core';
import { map, of } from 'rxjs';
import { SeismicGateway } from '../application/seismic-gateway';

@Injectable({ providedIn: 'root' })
export class MockSeismicGateway extends SeismicGateway {
  override latest() {
    return this.recent().pipe(map(({ events }) => events[0] ?? null));
  }

  override recent() {
    return of({
      syncedAt: '2026-11-28T10:23:00Z',
      events: [
        {
          id: '2026-836',
          code: '2026-836',
          occurredAt: '2026-11-28T10:20:00Z',
          magnitude: 4.4,
          description: '108 km al S de Tacna',
          department: 'Tacna',
          latitude: -18.97,
          longitude: -70.26,
        },
      ],
    });
  }
}
