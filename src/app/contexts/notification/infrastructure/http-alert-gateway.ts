import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { endpoint, inlineHttpErrors } from '../../../core/http/gateway';
import { AlertGateway } from '../application/alert-gateway';
import { Alert, AlertAction, Threshold } from '../domain/alert';
import { assembleAlert, assembleThreshold } from './alert-assembler';

@Injectable({ providedIn: 'root' })
export class HttpAlertGateway extends AlertGateway {
  private readonly http = inject(HttpClient);

  override list(buildingId: string) {
    return this.http
      .get<Alert[]>(endpoint('/alerts'), { params: { buildingId } })
      .pipe(map((rows) => rows.map(assembleAlert)));
  }

  override details(alertId: string) {
    return this.http
      .get<Alert>(this.path(alertId), { context: new HttpContext().set(inlineHttpErrors, true) })
      .pipe(map(assembleAlert));
  }

  override change(alertId: string, action: AlertAction) {
    return this.http.patch<Alert>(this.path(alertId) + '/' + action, null).pipe(map(assembleAlert));
  }

  override thresholds(buildingId: string) {
    return this.http
      .get<Threshold[]>(endpoint('/thresholds'), { params: { buildingId } })
      .pipe(map((rows) => rows.map(assembleThreshold)));
  }

  override saveThreshold(
    sensorId: string,
    buildingId: string,
    warningValue: number,
    criticalValue: number,
  ) {
    return this.http
      .put<Threshold>(endpoint('/thresholds/') + encodeURIComponent(sensorId), {
        buildingId,
        warningValue,
        criticalValue,
      })
      .pipe(map(assembleThreshold));
  }

  private path(id: string): string {
    return endpoint('/alerts/') + encodeURIComponent(id);
  }
}
