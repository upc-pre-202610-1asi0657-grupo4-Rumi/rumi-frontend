export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
export type AlertAction = 'acknowledge' | 'resolve';

export interface Alert {
  id: string;
  buildingId: string;
  type: 'SEISMIC_RISK' | 'THRESHOLD_EXCEEDED';
  severity: Severity;
  status: AlertStatus;
  title: string;
  message: string;
  evacuationRequired: boolean;
  occurredAt: string;
  createdAt: string;
  riskIndexId?: string | null;
  seismicEventId?: string | null;
}

export interface Threshold {
  buildingId: string;
  sensorId: string;
  warningValue: number;
  criticalValue: number;
  updatedAt: string;
}
