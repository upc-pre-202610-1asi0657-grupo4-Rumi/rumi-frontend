import { Observable } from 'rxjs';
import {
  ChecklistAnswer,
  ChecklistResponse,
  ChecklistTemplate,
  EvacuationPlan,
} from '../domain/safety';

export abstract class SafetyGateway {
  abstract readonly editable: boolean;
  abstract plan(buildingId: string): Observable<EvacuationPlan | null>;
  abstract savePlan(plan: EvacuationPlan): Observable<EvacuationPlan>;
  abstract template(): Observable<ChecklistTemplate>;
  abstract submit(
    buildingId: string,
    templateId: string,
    answers: ChecklistAnswer[],
  ): Observable<ChecklistResponse>;
  abstract results(buildingId: string): Observable<ChecklistResponse[] | null>;
}
