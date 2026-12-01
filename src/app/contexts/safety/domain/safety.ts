export interface EvacuationRoute {
  id: string;
  description: string;
  mapUrl?: string | null;
}
export interface SafePoint {
  id: string;
  name: string;
  location: { latitude: number; longitude: number };
}
export interface EvacuationPlan {
  id: string;
  buildingId: string;
  version: number;
  updatedAt: string;
  routes: EvacuationRoute[];
  safePoints: SafePoint[];
}
export interface ChecklistTemplate {
  id: string;
  name: string;
  version: number;
  items: { id: string; position: number; label: string }[];
}
export interface ChecklistAnswer {
  itemId: string;
  checked: boolean;
}
export interface ChecklistResponse {
  id: string;
  templateId: string;
  buildingId: string;
  residentUserId: string;
  submittedAt: string;
  answers: ChecklistAnswer[];
}
