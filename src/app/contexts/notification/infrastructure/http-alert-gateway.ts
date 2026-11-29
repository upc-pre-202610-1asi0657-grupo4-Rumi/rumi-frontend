import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { endpoint } from '../../../core/http/gateway';
import { AlertGateway } from '../application/alert-gateway';
import { Alert, AlertAction, Threshold } from '../domain/alert';

@Injectable({ providedIn: 'root' })
export class HttpAlertGateway extends AlertGateway {
  private readonly http = inject(HttpClient);

  override list(buildingId: string) {
    return this.http.get<Alert[]>(endpoint('/alerts'), { params: { buildingId } });
  }

  override change(alertId: string, action: AlertAction) {
    return this.http.patch<Alert>(
      endpoint('/alerts/') + encodeURIComponent(alertId) + '/' + action,
      null,
    );
  }

  override thresholds(buildingId: string) {
    return this.http.get<Threshold[]>(endpoint('/thresholds'), { params: { buildingId } });
  }

  override saveThreshold(
    sensorId: string,
    buildingId: string,
    warningValue: number,
    criticalValue: number,
  ) {
    return this.http.put<Threshold>(endpoint('/thresholds/') + encodeURIComponent(sensorId), {
      buildingId,
      warningValue,
      criticalValue,
    });
  }
}
