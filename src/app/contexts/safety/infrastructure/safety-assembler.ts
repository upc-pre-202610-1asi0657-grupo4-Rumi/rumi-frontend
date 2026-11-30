import { ChecklistResponse, ChecklistTemplate, EvacuationPlan } from '../domain/safety';

type PlanDto = Omit<EvacuationPlan, 'routes' | 'safePoints'> & {
  routes: Readonly<EvacuationPlan['routes']>;
  safePoints: Readonly<EvacuationPlan['safePoints']>;
};
type TemplateDto = Omit<ChecklistTemplate, 'items'> & {
  items: Readonly<ChecklistTemplate['items']>;
};
type ResponseDto = Omit<ChecklistResponse, 'answers'> & {
  answers: Readonly<ChecklistResponse['answers']>;
};

export function assemblePlan(dto: PlanDto): EvacuationPlan {
  const { id, buildingId, version, updatedAt, routes, safePoints } = dto;
  return {
    id,
    buildingId,
    version,
    updatedAt,
    routes: routes.map(({ id, description, mapUrl }) => ({ id, description, mapUrl })),
    safePoints: safePoints.map(({ id, name, location: { latitude, longitude } }) => ({
      id,
      name,
      location: { latitude, longitude },
    })),
  };
}

export function assembleTemplate(dto: TemplateDto): ChecklistTemplate {
  const { id, name, version, items } = dto;
  return {
    id,
    name,
    version,
    items: items
      .map(({ id, label, position }) => ({ id, label, position }))
      .sort((a, b) => a.position - b.position),
  };
}

export function assembleResponse(dto: ResponseDto): ChecklistResponse {
  const { id, buildingId, templateId, residentUserId, submittedAt, answers } = dto;
  return {
    id,
    buildingId,
    templateId,
    residentUserId,
    submittedAt,
    answers: answers.map(({ itemId, checked }) => ({ itemId, checked })),
  };
}
