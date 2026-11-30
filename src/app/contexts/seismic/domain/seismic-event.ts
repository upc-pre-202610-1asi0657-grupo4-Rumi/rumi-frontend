export interface SeismicEvent {
  id: string;
  code?: string;
  occurredAt: string;
  magnitude: number;
  description: string;
  latitude: number | null;
  longitude: number | null;
  depthKm?: number;
  department?: string;
  magnitudeScale?: string;
  reportNumber?: number;
  depthClass?: string;
  intensity?: string;
  region?: string;
  source?: string;
}
export interface RecentEvents {
  events: SeismicEvent[];
  syncedAt: string | null;
  feed?: string;
  stale?: boolean;
}
