import { Injectable, inject } from '@angular/core';
import { defer, delay, of } from 'rxjs';
import { DemoRecords } from '../../../core/config/demo-records';
import { gatewayError } from '../../../core/http/gateway';
import { AlertGateway } from '../application/alert-gateway';
import { Alert, AlertAction, Threshold } from '../domain/alert';

const demoId = '71fb9c9a-8a11-44b9-9a21-c6b8af31dde7';
const example: Alert[] = [
  {
    id: 'demo-risk',
    buildingId: demoId,
    type: 'SEISMIC_RISK',
    severity: 'HIGH',
    status: 'OPEN',
    title: 'Anomalía detectada',
    message:
      'Se observó un cambio de frecuencia respecto de la línea base tras el sismo reportado por el IGP.',
    evacuationRequired: true,
    occurredAt: '2026-11-28T10:20:00Z',
    createdAt: '2026-11-28T10:20:10Z',
    seismicEventId: '2026-836',
  },
  {
    id: 'demo-threshold',
    buildingId: demoId,
    type: 'THRESHOLD_EXCEEDED',
    severity: 'MEDIUM',
    status: 'ACKNOWLEDGED',
    title: 'Anomalía detectada',
    message: 'La lectura del sensor del piso medio superó su umbral de advertencia.',
    evacuationRequired: false,
    occurredAt: '2026-11-27T20:30:00Z',
    createdAt: '2026-11-27T20:30:10Z',
  },
];

@Injectable({ providedIn: 'root' })
export class MockAlertGateway extends AlertGateway {
  private readonly records = inject(DemoRecords);

  override list(buildingId: string) {
    return defer(() =>
      of(this.records.read('alerts', example).filter((alert) => alert.buildingId === buildingId)),
    ).pipe(delay(160));
  }

  override details(alertId: string) {
    return defer(() => {
      const alert = this.records.read('alerts', example).find((item) => item.id === alertId);
      if (!alert) throw gatewayError(404);
      return of(alert);
    });
  }

  override change(alertId: string, action: AlertAction) {
    return defer(() => {
      const alerts = this.records.read('alerts', example);
      const current = alerts.find((alert) => alert.id === alertId);
      if (!current) throw gatewayError(404);
      if (current.status === 'RESOLVED' || (action === 'acknowledge' && current.status !== 'OPEN'))
        throw gatewayError(409);
      const updated: Alert = {
        ...current,
        status: action === 'acknowledge' ? 'ACKNOWLEDGED' : 'RESOLVED',
      };
      this.records.write(
        'alerts',
        alerts.map((alert) => (alert.id === alertId ? updated : alert)),
      );
      return of(updated);
    });
  }

  override thresholds(buildingId: string) {
    return defer(() =>
      of(
        this.records
          .read<Threshold[]>('thresholds', [])
          .filter((item) => item.buildingId === buildingId),
      ),
    );
  }

  override saveThreshold(
    sensorId: string,
    buildingId: string,
    warningValue: number,
    criticalValue: number,
  ) {
    return defer(() => {
      const current = this.records.read<Threshold[]>('thresholds', []);
      const saved = {
        sensorId,
        buildingId,
        warningValue,
        criticalValue,
        updatedAt: new Date().toISOString(),
      };
      this.records.write('thresholds', [
        ...current.filter((item) => item.sensorId !== sensorId),
        saved,
      ]);
      return of(saved);
    });
  }
}
