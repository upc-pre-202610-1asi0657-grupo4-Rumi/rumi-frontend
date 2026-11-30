import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, throwError } from 'rxjs';
import { endpoint, gatewayError } from '../../../core/http/gateway';
import { FileUpload, MaintenanceGateway } from '../application/maintenance-gateway';
import {
  DamageInput,
  DamageReport,
  Inspection,
  InspectionInput,
  ReportSeverity,
  ReportStatus,
} from '../domain/maintenance';

import {
  DamageBoardDto,
  assembleDamageBoard,
  assembleInspection,
  assembleReport,
} from './maintenance-assembler';

@Injectable({ providedIn: 'root' })
export class HttpMaintenanceGateway extends MaintenanceGateway {
  private readonly http = inject(HttpClient);
  override inspections(buildingId: string) {
    return this.http
      .get<Inspection[]>(endpoint('/inspections'), { params: { buildingId } })
      .pipe(map((items) => items.map(assembleInspection)));
  }
  override reports(buildingId: string) {
    return this.http
      .get<DamageBoardDto>(endpoint('/damage-reports/board'), {
        params: { buildingId, includeResolved: true },
      })
      .pipe(map(assembleDamageBoard));
  }
  override report(input: DamageInput) {
    return this.http
      .post<DamageReport>(endpoint('/damage-reports'), input)
      .pipe(map(assembleReport));
  }
  override schedule(input: InspectionInput) {
    return this.http
      .post<Inspection>(endpoint('/inspections'), input)
      .pipe(map(assembleInspection));
  }
  override inspectionState(id: string, action: 'start' | 'complete') {
    return this.http
      .patch<Inspection>(endpoint('/inspections/') + encodeURIComponent(id) + '/' + action, null)
      .pipe(map(assembleInspection));
  }
  override review(id: string, severity: ReportSeverity, status: ReportStatus) {
    return this.http
      .patch<DamageReport>(endpoint('/damage-reports/') + encodeURIComponent(id) + '/review', {
        severity,
        status,
      })
      .pipe(map(assembleReport));
  }
}

@Injectable({ providedIn: 'root' })
export class PendingFileUpload extends FileUpload {
  readonly available = false;
  override attach() {
    return throwError(() => gatewayError(501));
  }
}
