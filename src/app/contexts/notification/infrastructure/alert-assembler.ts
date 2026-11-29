import { Alert, Threshold } from '../domain/alert';

export function assembleAlert(dto: Alert): Alert {
  const {
    id,
    buildingId,
    type,
    severity,
    status,
    title,
    message,
    evacuationRequired,
    occurredAt,
    createdAt,
    riskIndexId,
    seismicEventId,
  } = dto;
  return {
    id,
    buildingId,
    type,
    severity,
    status,
    title,
    message,
    evacuationRequired,
    occurredAt,
    createdAt,
    riskIndexId,
    seismicEventId,
  };
}

export function assembleThreshold(dto: Threshold): Threshold {
  const { buildingId, sensorId, warningValue, criticalValue, updatedAt } = dto;
  return { buildingId, sensorId, warningValue, criticalValue, updatedAt };
}
