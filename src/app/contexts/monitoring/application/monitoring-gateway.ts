import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Trend } from '../domain/trend';

export abstract class MonitoringGateway {
  abstract trend(buildingId: string): Observable<Trend | null>;
}

@Injectable({ providedIn: 'root' })
export class PendingMonitoringGateway extends MonitoringGateway {
  override trend() {
    return of(null);
  }
}
