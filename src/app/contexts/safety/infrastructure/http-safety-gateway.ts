import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, of, throwError } from 'rxjs';
import { endpoint, gatewayError, inlineHttpErrors } from '../../../core/http/gateway';
import { SafetyGateway } from '../application/safety-gateway';
import {
  ChecklistAnswer,
  ChecklistResponse,
  ChecklistTemplate,
  EvacuationPlan,
} from '../domain/safety';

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
    return this.http.get<ChecklistTemplate>(endpoint('/checklists/templates/current'));
  }
  override submit(buildingId: string, templateId: string, answers: ChecklistAnswer[]) {
    return this.http.post<ChecklistResponse>(endpoint('/checklists/responses'), {
      buildingId,
      templateId,
      answers,
    });
  }
  override results() {
    return of(null);
  }
}
