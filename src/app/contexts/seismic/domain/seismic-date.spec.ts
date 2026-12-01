import { describe, expect, it } from 'vitest';
import { beginsBeforeRecent, eventsInRange, limaDay, seismicRange } from './seismic-date';
import { SeismicEvent } from './seismic-event';

describe('Lima seismic date filters', () => {
  it('uses the previous date in Lima before 05:00 UTC', () => {
    const instant = new Date('2026-12-01T04:59:59.999Z');
    expect(limaDay(instant)).toBe('2026-11-30');
    expect(seismicRange({ kind: 'today' }, instant)).toEqual({
      from: '2026-11-30T05:00:00.000Z',
      to: '2026-12-01T04:59:59.999Z',
    });
    expect(seismicRange({ kind: 'yesterday' }, instant)?.from).toBe('2026-11-29T05:00:00.000Z');
    expect(seismicRange({ kind: 'week' }, instant)?.from).toBe('2026-11-24T05:00:00.000Z');
  });

  it('keeps both inclusive endpoints and detects an earlier Lima day', () => {
    const makeEvent = (occurredAt: string): SeismicEvent => ({
      id: occurredAt,
      occurredAt,
      magnitude: 4.5,
      description: '',
      latitude: 0,
      longitude: 0,
    });
    const start = makeEvent('2026-11-30T05:00:00.000Z');
    const end = makeEvent('2026-12-01T04:59:59.999Z');
    const following = makeEvent('2026-12-01T05:00:00.000Z');
    const prior = makeEvent('2026-11-30T04:59:59.999Z');
    const range = seismicRange({ kind: 'day', day: '2026-11-30' })!;
    expect(eventsInRange([following, end, start, prior], range)).toEqual([end, start]);
    expect(beginsBeforeRecent(end, range)).toBe(false);
    expect(beginsBeforeRecent(following, range)).toBe(true);
  });
});
