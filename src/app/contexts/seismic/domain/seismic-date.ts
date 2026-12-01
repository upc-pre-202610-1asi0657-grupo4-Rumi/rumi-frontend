import { SeismicEvent } from './seismic-event';

export interface SeismicRange {
  from: string;
  to: string;
}

export type SeismicFilter =
  { kind: 'recent' | 'today' | 'yesterday' | 'week' } | { kind: 'day'; day: string };

const zone = 'America/Lima';
const dayMs = 86_400_000;
const limaDayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: zone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const limaOffsetFormatter = new Intl.DateTimeFormat('en', {
  timeZone: zone,
  timeZoneName: 'longOffset',
});

export function limaDay(value: number | Date): string {
  const parts = limaDayFormatter.formatToParts(value);
  return ['year', 'month', 'day']
    .map((type) => parts.find((part) => part.type === type)?.value)
    .join('-');
}

function addDays(day: string, days: number): string {
  return new Date(Date.parse(day + 'T00:00:00Z') + days * dayMs).toISOString().slice(0, 10);
}

function limaMidnight(day: string): number {
  const offset = limaOffsetFormatter
    .formatToParts(new Date(day + 'T12:00:00Z'))
    .find((part) => part.type === 'timeZoneName')
    ?.value.slice(3);
  return Date.parse(day + 'T00:00:00' + (offset || 'Z'));
}

export function seismicRange(filter: SeismicFilter, now: Date = new Date()): SeismicRange | null {
  if (filter.kind === 'recent') return null;
  const today = limaDay(now);
  const last =
    filter.kind === 'day' ? filter.day : filter.kind === 'yesterday' ? addDays(today, -1) : today;
  const first = filter.kind === 'week' ? addDays(today, -6) : last;
  return {
    from: new Date(limaMidnight(first)).toISOString(),
    to: new Date(limaMidnight(addDays(last, 1)) - 1).toISOString(),
  };
}

export function eventsInRange(events: SeismicEvent[], range: SeismicRange): SeismicEvent[] {
  const from = Date.parse(range.from);
  const to = Date.parse(range.to);
  return events.filter((event) => {
    const occurredAt = Date.parse(event.occurredAt);
    return occurredAt >= from && occurredAt <= to;
  });
}

export function beginsBeforeRecent(oldest: SeismicEvent | undefined, range: SeismicRange): boolean {
  return !!oldest && Date.parse(range.from) < limaMidnight(limaDay(new Date(oldest.occurredAt)));
}
