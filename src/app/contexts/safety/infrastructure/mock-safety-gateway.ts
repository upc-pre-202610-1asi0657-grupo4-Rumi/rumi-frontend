import { Injectable, inject } from '@angular/core';
import { defer, of } from 'rxjs';
import { SessionStore } from '../../../core/auth/session-store';
import { DemoRecords } from '../../../core/config/demo-records';
import { gatewayError } from '../../../core/http/gateway';
import { SafetyGateway } from '../application/safety-gateway';
import {
  ChecklistAnswer,
  ChecklistResponse,
  ChecklistTemplate,
  EvacuationPlan,
} from '../domain/safety';

const sample: ChecklistTemplate = {
  id: 'demo-checklist',
  name: 'Checklist post-sismo',
  version: 1,
  items: [
    {
      id: 'alerts',
      position: 1,
      label: 'Consulta las alertas y las indicaciones de las autoridades.',
    },
    { id: 'plan', position: 2, label: 'Revisa el plan de evacuación de tu edificio.' },
    {
      id: 'report',
      position: 3,
      label: 'Registra los daños observados para informar al administrador.',
    },
  ],
};

@Injectable({ providedIn: 'root' })
export class MockSafetyGateway extends SafetyGateway {
  private readonly records = inject(DemoRecords);
  private readonly sessions = inject(SessionStore);
  readonly editable = true;

  override plan(buildingId: string) {
    const example: EvacuationPlan = {
      id: 'demo-plan-' + buildingId,
      buildingId,
      version: 1,
      updatedAt: '2026-11-24T15:00:00Z',
      routes: [
        {
          id: 'access',
          description: 'Recorrido señalizado hacia la salida principal del edificio.',
        },
      ],
      safePoints: [
        {
          id: 'meeting',
          name: 'Punto de encuentro del edificio (demo)',
          location: { latitude: -12.1212, longitude: -77.0297 },
        },
      ],
    };
    return defer(() => of(this.records.read<EvacuationPlan>('plan.' + buildingId, example)));
  }

  override savePlan(plan: EvacuationPlan) {
    return defer(() => {
      const saved = { ...plan, version: plan.version + 1, updatedAt: new Date().toISOString() };
      this.records.write('plan.' + plan.buildingId, saved);
      return of(saved);
    });
  }

  override template() {
    return of(sample);
  }

  override submit(buildingId: string, templateId: string, answers: ChecklistAnswer[]) {
    return defer(() => {
      const user = this.sessions.current();
      if (user?.role !== 'RESIDENT' || !user.buildingIds.includes(buildingId))
        throw gatewayError(403);
      const submitted: ChecklistResponse = {
        id: crypto.randomUUID(),
        buildingId,
        templateId,
        answers,
        residentUserId: user.userId,
        submittedAt: new Date().toISOString(),
      };
      this.records.write('checklists.' + buildingId, [
        ...this.records.read<ChecklistResponse[]>('checklists.' + buildingId, []),
        submitted,
      ]);
      return of(submitted);
    });
  }

  override results(buildingId: string) {
    return defer(() => of(this.records.read<ChecklistResponse[]>('checklists.' + buildingId, [])));
  }
}
