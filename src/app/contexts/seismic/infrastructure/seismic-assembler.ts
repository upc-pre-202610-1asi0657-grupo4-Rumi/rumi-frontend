import { RecentEvents, SeismicEvent } from '../domain/seismic-event';

export interface SeismicEventDto {
  id: string;
  igpCode?: string | null;
  reportNumber?: number | null;
  occurredAt: string;
  magnitude: { value: number; scale: string };
  epicenter: { latitude: number; longitude: number; description: string };
  depthKm?: number | null;
  depthClass?: string | null;
  intensity?: string | null;
  region?: string | null;
  source: string;
}

export interface RecentEventsDto {
  feed: string;
  lastSyncAt: string | null;
  stale: boolean;
  events: readonly SeismicEventDto[];
}

export function assembleSeismicEvent(dto: SeismicEventDto): SeismicEvent {
  const {
    id,
    occurredAt,
    epicenter,
    magnitude,
    igpCode,
    depthKm,
    depthClass,
    intensity,
    region,
    source,
    reportNumber,
  } = dto;
  return {
    id,
    occurredAt,
    magnitude: magnitude.value,
    magnitudeScale: magnitude.scale,
    description: epicenter.description,
    latitude: epicenter.latitude,
    longitude: epicenter.longitude,
    code: igpCode ?? undefined,
    depthKm: depthKm ?? undefined,
    depthClass: depthClass ?? undefined,
    intensity: intensity ?? undefined,
    region: region ?? undefined,
    source,
    reportNumber: reportNumber ?? undefined,
  };
}

export function assembleRecentEvents(dto: RecentEventsDto): RecentEvents {
  return {
    feed: dto.feed,
    syncedAt: dto.lastSyncAt,
    stale: dto.stale,
    events: [...dto.events]
      .sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt))
      .slice(0, 20)
      .map(assembleSeismicEvent),
  };
}
