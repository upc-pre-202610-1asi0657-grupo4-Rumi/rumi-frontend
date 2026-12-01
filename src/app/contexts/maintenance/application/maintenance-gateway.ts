import { Observable } from 'rxjs';
import {
  DamageInput,
  DamageReport,
  Inspection,
  InspectionInput,
  ReportSeverity,
  ReportStatus,
} from '../domain/maintenance';

export abstract class MaintenanceGateway {
  abstract inspections(buildingId: string): Observable<Inspection[]>;
  abstract reports(buildingId: string): Observable<DamageReport[]>;
  abstract report(input: DamageInput): Observable<DamageReport>;
  abstract schedule(input: InspectionInput): Observable<Inspection>;
  abstract inspectionState(id: string, action: 'start' | 'complete'): Observable<Inspection>;
  abstract review(
    id: string,
    severity: ReportSeverity,
    status: ReportStatus,
  ): Observable<DamageReport>;
}

export abstract class FileUpload {
  abstract readonly available: boolean;
  abstract attach(file: File, buildingId: string): Observable<string>;
}
