export interface SeismicEvent {
  id: string;
  code?: string;
  occurredAt: string;
  magnitude: number;
  description: string;
  latitude: number;
  longitude: number;
  depthKm?: number;
  department?: string;
}
export interface RecentEvents {
  events: SeismicEvent[];
  syncedAt: string | null;
}
