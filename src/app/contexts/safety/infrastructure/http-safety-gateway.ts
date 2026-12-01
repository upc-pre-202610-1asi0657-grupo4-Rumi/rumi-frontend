import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, map, of, throwError } from 'rxjs';
import { endpoint, gatewayError, inlineHttpErrors } from '../../../core/http/gateway';
import { SafetyGateway } from '../application/safety-gateway';
import {
  ChecklistAnswer,
  ChecklistResponse,
  ChecklistTemplate,
  EvacuationPlan,
} from '../domain/safety';
import { assemblePlan, assembleResponse, assembleTemplate } from './safety-assembler';

@Injectable({ providedIn: 'root' })
export class HttpSafetyGateway extends SafetyGateway {
  private readonly http = inject(HttpClient);
  readonly editable = false;
  override plan(buildingId: string) {
    return this.http
      .get<EvacuationPlan>(endpoint('/evacuation-plans'), {
        params: { buildingId },
        context: new HttpContext().set(inlineHttpErrors, true),
      })
      .pipe(
        map(assemblePlan),
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 404
            ? of(null)
            : throwError(() => error),
        ),
      );
  }
  override savePlan() {
    return throwError(() => gatewayError(501));
  }
  override template() {
    return this.http
      .get<ChecklistTemplate>(endpoint('/checklists/templates/current'))
      .pipe(map(assembleTemplate));
  }
  override submit(buildingId: string, templateId: string, answers: ChecklistAnswer[]) {
    return this.http
      .post<ChecklistResponse>(endpoint('/checklists/responses'), {
        buildingId,
        templateId,
        answers,
      })
      .pipe(map(assembleResponse));
  }
  override results(buildingId: string) {
    return this.http
      .get<ChecklistResponse[]>(endpoint('/checklists/responses'), {
        params: { buildingId },
        context: new HttpContext().set(inlineHttpErrors, true),
      })
      .pipe(map((rows) => rows.map(assembleResponse)));
  }
}
