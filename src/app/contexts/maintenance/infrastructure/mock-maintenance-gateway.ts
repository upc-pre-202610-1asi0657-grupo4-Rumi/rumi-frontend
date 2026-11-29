import { Injectable, inject } from '@angular/core';
import { defer, of } from 'rxjs';
import { DemoRecords } from '../../../core/config/demo-records';
import { gatewayError } from '../../../core/http/gateway';
import { FileUpload, MaintenanceGateway } from '../application/maintenance-gateway';
import {
  DamageInput,
  DamageReport,
  Inspection,
  InspectionInput,
  ReportSeverity,
  ReportStatus,
} from '../domain/maintenance';

@Injectable({ providedIn: 'root' })
export class MockFileUpload extends FileUpload {
  readonly available = true;
  override attach(file: File) {
    return defer(() => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5_000_000)
        throw gatewayError(400);
      return of('https://example.invalid/demo-photo/' + crypto.randomUUID());
    });
  }
}

const sample: Inspection[] = [
  {
    id: 'demo-inspection',
    buildingId: '71fb9c9a-8a11-44b9-9a21-c6b8af31dde7',
    engineerName: 'Ing. Valeria Ramos',
    status: 'PENDING',
    scheduledDate: '2026-12-01T15:00:00Z',
  },
];

@Injectable({ providedIn: 'root' })
export class MockMaintenanceGateway extends MaintenanceGateway {
  private readonly records = inject(DemoRecords);
  override inspections(buildingId: string) {
    return defer(() =>
      of(this.inspectionRecords().filter((item) => item.buildingId === buildingId)),
    );
  }
  override reports(buildingId: string) {
    return defer(() => of(this.reportRecords().filter((item) => item.buildingId === buildingId)));
  }
  override report(input: DamageInput) {
    return defer(() => {
      const report: DamageReport = {
        ...input,
        id: crypto.randomUUID(),
        severity: null,
        status: 'REPORTED',
        reportedAt: new Date().toISOString(),
      };
      this.records.write('reports', [...this.reportRecords(), report]);
      return of(report);
    });
  }
  override schedule(input: InspectionInput) {
    return defer(() => {
      const inspection: Inspection = { ...input, id: crypto.randomUUID(), status: 'PENDING' };
      this.records.write('inspections', [...this.inspectionRecords(), inspection]);
      return of(inspection);
    });
  }
  override inspectionState(id: string, action: 'start' | 'complete') {
    return defer(() => {
      const records = this.inspectionRecords();
      const current = records.find((item) => item.id === id);
      if (!current) throw gatewayError(404);
      if (action === 'start' ? current.status !== 'PENDING' : current.status !== 'IN_PROGRESS')
        throw gatewayError(409);
      const updated: Inspection = {
        ...current,
        status: action === 'start' ? 'IN_PROGRESS' : 'COMPLETED',
      };
      this.records.write(
        'inspections',
        records.map((item) => (item.id === id ? updated : item)),
      );
      return of(updated);
    });
  }
  override review(id: string, severity: ReportSeverity, status: ReportStatus) {
    return defer(() => {
      const records = this.reportRecords();
      const current = records.find((item) => item.id === id);
      if (!current) throw gatewayError(404);
      const updated: DamageReport = { ...current, severity, status };
      this.records.write(
        'reports',
        records.map((item) => (item.id === id ? updated : item)),
      );
      return of(updated);
    });
  }
  private inspectionRecords() {
    return this.records.read('inspections', sample);
  }
  private reportRecords() {
    return this.records.read<DamageReport[]>('reports', []);
  }
}
