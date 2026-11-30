import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { HttpSeismicGateway } from './http-seismic-gateway';
import { describe, expect, it } from 'vitest';
import { assembleRecentEvents, assembleSeismicEvent } from './seismic-assembler';

// Example responses from the service’s develop OpenAPI document.
describe('seismic response assemblers', () => {
  it('maps the real feed fields and retains events when the feed is stale', () => {
    const data = {
      feed: 'IGP-CENSIS',
      lastSyncAt: '2026-11-28T17:46:10Z',
      stale: false,
      events: [
        {
          id: '4e5f6071-8293-4ba4-85d6-e7f8a9b0c1d2',
          igpCode: '2026-838',
          reportNumber: 838,
          occurredAt: '2026-11-28T17:45:44Z',
          magnitude: {
            value: 4.5,
            scale: 'M',
          },
          epicenter: {
            latitude: -7.28,
            longitude: -81.01,
            description: '128 km al O de Pimentel, Chiclayo - Lambayeque',
          },
          depthKm: 24,
          depthClass: 'Superficial',
          intensity: 'III Pimentel',
          region: 'OCEANO',
          source: 'IGP',
        },
        {
          id: '3d4e5f60-7182-4a93-b4c5-d6e7f8a9b0c1',
          igpCode: '2026-836',
          reportNumber: 836,
          occurredAt: '2026-11-28T02:55:34Z',
          magnitude: {
            value: 4.4,
            scale: 'M',
          },
          epicenter: {
            latitude: -18.95,
            longitude: -70.52,
            description: '108 km al S de Tacna, Tacna - Tacna',
          },
          depthKm: 68,
          depthClass: 'Intermedio',
          intensity: 'II-III Tacna',
          region: 'OCEANO',
          source: 'IGP',
        },
      ],
    } as const;
    const result = assembleRecentEvents(data);
    expect(result).toMatchObject({ feed: data.feed, syncedAt: data.lastSyncAt, stale: false });
    expect(result.events.map((event) => event.code)).toEqual(['2026-838', '2026-836']);
    expect(assembleRecentEvents({ ...data, stale: true }).events).toEqual(result.events);
  });

  it('maps the latest reported IGP event', () => {
    const data = {
      id: '3d4e5f60-7182-4a93-b4c5-d6e7f8a9b0c1',
      igpCode: '2026-836',
      reportNumber: 836,
      occurredAt: '2026-11-28T02:55:34Z',
      magnitude: {
        value: 4.4,
        scale: 'M',
      },
      epicenter: {
        latitude: -18.95,
        longitude: -70.52,
        description: '108 km al S de Tacna, Tacna - Tacna',
      },
      depthKm: 68,
      depthClass: 'Intermedio',
      intensity: 'II-III Tacna',
      region: 'OCEANO',
      source: 'IGP',
    } as const;
    const result = assembleSeismicEvent(data);
    expect(result).toMatchObject({
      code: data.igpCode,
      depthKm: data.depthKm,
      magnitude: 4.4,
      latitude: data.epicenter.latitude,
      department: data.region,
      region: data.region,
    });
  });
});

describe('seismic HTTP gateway', () => {
  it('requests the latest twenty and the bounded history separately', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const gateway = TestBed.inject(HttpSeismicGateway);
    const http = TestBed.inject(HttpTestingController);
    const recent = firstValueFrom(gateway.recent());
    http
      .expectOne('/api/v1/seismic-events/recent?limit=20')
      .flush({ feed: 'IGP-CENSIS', lastSyncAt: null, stale: true, events: [] });
    expect(await recent).toMatchObject({ stale: true, events: [] });

    const range = { from: '2026-11-30T05:00:00.000Z', to: '2026-12-01T04:59:59.999Z' };
    const history = firstValueFrom(gateway.history(range));
    const request = http.expectOne(({ url }) => url === '/api/v1/seismic-events');
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('from')).toBe(range.from);
    expect(request.request.params.get('to')).toBe(range.to);
    request.flush([]);
    expect(await history).toEqual([]);
    http.verify();
  });
});
