export interface TrendPoint {
  timestamp: string;
  frequency: number;
  drift: number;
}
export interface Trend {
  frequencyBaseline: number;
  driftBaseline: number;
  readings: TrendPoint[];
}
