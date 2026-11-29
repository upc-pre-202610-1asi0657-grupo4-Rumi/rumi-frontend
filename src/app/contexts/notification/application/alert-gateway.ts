import { Observable } from 'rxjs';
import { Alert, AlertAction, Threshold } from '../domain/alert';

export abstract class AlertGateway {
  abstract list(buildingId: string): Observable<Alert[]>;
  abstract details(alertId: string): Observable<Alert>;
  abstract change(alertId: string, action: AlertAction): Observable<Alert>;
  abstract thresholds(buildingId: string): Observable<Threshold[]>;
  abstract saveThreshold(
    sensorId: string,
    buildingId: string,
    warningValue: number,
    criticalValue: number,
  ): Observable<Threshold>;
}
