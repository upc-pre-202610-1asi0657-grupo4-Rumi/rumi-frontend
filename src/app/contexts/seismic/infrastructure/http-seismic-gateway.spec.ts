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
      region: data.region,
    });
  });
});
