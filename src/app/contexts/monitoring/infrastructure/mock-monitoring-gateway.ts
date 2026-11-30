import { Injectable } from '@angular/core';
import { of } from 'rxjs';
import { MonitoringGateway } from '../application/monitoring-gateway';
const demoBuildings = new Set([
  '71fb9c9a-8a11-44b9-9a21-c6b8af31dde7',
  'de7dc5a8-f4b6-4d6d-affa-1b8ca4903845',
]);

@Injectable({ providedIn: 'root' })
export class MockMonitoringGateway extends MonitoringGateway {
  override trend(buildingId: string) {
    if (!demoBuildings.has(buildingId)) return of(null);
    const frequency = [3.9, 3.93, 3.91, 3.86, 3.8, 3.84];
    const drift = [0.16, 0.2, 0.18, 0.26, 0.32, 0.23];
    return of({
      frequencyBaseline: 3.92,
      driftBaseline: 0.17,
      readings: frequency.map((value, i) => ({
        frequency: value,
        drift: drift[i],
        timestamp: new Date(Date.UTC(2026, 10, 23 + i, 10)).toISOString(),
      })),
    });
  }
}
