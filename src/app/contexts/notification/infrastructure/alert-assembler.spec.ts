import { describe, expect, it } from 'vitest';
import { assembleAlert, assembleThreshold } from './alert-assembler';

// Example responses from the service’s develop OpenAPI document.
describe('notification response assemblers', () => {
  it('keeps the Spanish alert text and evacuation flag from the API', () => {
    const data = {
      id: '6f1d2c3b-4a5e-4f6d-8c7b-9a0e1f2d3c4b',
      buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
      type: 'SEISMIC_RISK',
      severity: 'CRITICAL',
      status: 'OPEN',
      title: 'Anomalía estructural crítica tras un sismo',
      message:
        'Anomalía estructural crítica detectada tras un sismo. Fuente: reporte del IGP (evento 9e8d7c6b-5a4f-4e3d-b2c1-0a9f8e7d6c5b) y sensores del edificio. Detectado: 30/10/2026 09:32 (hora de Lima). Siga el plan de evacuación de su edificio y las indicaciones de las autoridades. Rumi complementa al SASPe; no es una alerta oficial.',
      evacuationRequired: true,
      riskIndexId: '4d2b8f6e-1a3c-4e5d-9f7b-2c4a6e8d0f13',
      seismicEventId: '9e8d7c6b-5a4f-4e3d-b2c1-0a9f8e7d6c5b',
      sensorId: null,
      zone: null,
      measuredValue: null,
      occurredAt: '2026-10-30T14:32:00Z',
      createdAt: '2026-10-30T14:32:04Z',
      acknowledgedAt: null,
      acknowledgedBy: null,
      resolvedAt: null,
    } as const;
    const result = assembleAlert(data);
    expect(result.message).toBe(data.message);
    expect(result.evacuationRequired).toBe(true);
    expect(result.buildingId).toBe(data.buildingId);
  });

  it('maps each alert threshold', () => {
    const data = {
      sensorId: '5d1c2f0e-8f4a-4a53-9a7e-0f3b1c9d7a11',
      buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
      warningValue: 0.05,
      criticalValue: 0.1,
      updatedAt: '2026-10-30T15:00:00Z',
    } as const;
    const result = assembleThreshold(data);
    expect(result).toEqual(data);
  });
});
