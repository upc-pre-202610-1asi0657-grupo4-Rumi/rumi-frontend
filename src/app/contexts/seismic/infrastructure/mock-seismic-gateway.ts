import { Injectable } from '@angular/core';
import { of } from 'rxjs';
import { SeismicGateway } from '../application/seismic-gateway';
import { eventsInRange, SeismicRange } from '../domain/seismic-date';
import { assembleRecentEvents } from './seismic-assembler';
import fixture from './reported-events.fixture.json';

// Snapshot from rumi-seismic-service/src/main/resources/igp/reported-events.json.
const recent = assembleRecentEvents({
  feed: 'IGP-CENSIS',
  lastSyncAt: '2026-11-28T18:00:00Z',
  stale: false,
  events: fixture,
});

@Injectable({ providedIn: 'root' })
export class MockSeismicGateway extends SeismicGateway {
  override latest() {
    return of(recent.events[0] ?? null);
  }

  override recent() {
    return of(recent);
  }

  override history(range: SeismicRange) {
    return of(eventsInRange(recent.events, range));
  }
}
