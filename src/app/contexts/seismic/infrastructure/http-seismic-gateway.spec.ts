import { describe, expect, it } from 'vitest';
import { assembleSeismicEvents } from './http-seismic-gateway';

describe('seismic event assembler', () => {
  it('keeps the twenty latest reports and maps the published epicenter and magnitude', () => {
    const events = Array.from({ length: 21 }, (_, index) => ({
      id: String(index + 1),
      occurredAt: new Date(Date.UTC(2026, 10, index + 1)).toISOString(),
      magnitude: { value: 4.4, scale: 'ML' },
      epicenter: { latitude: -18.97, longitude: -70.26, description: 'Tacna' },
      source: 'IGP',
    }));
    const summary = assembleSeismicEvents(events);
    expect(summary).toHaveLength(20);
    expect(summary[0]).toEqual({
      id: '21',
      occurredAt: events[20].occurredAt,
      magnitude: 4.4,
      latitude: -18.97,
      longitude: -70.26,
      description: 'Tacna',
    });
    expect(summary[19].id).toBe('2');
    expect(events[0].id).toBe('1');
  });
});
