import { Session } from '../../iam/domain/auth';
import { PlanCode } from '../domain/billing';

export function planFromParam(value: string | null): PlanCode | null {
  return value === 'MONTHLY' || value === 'ANNUAL' ? value : null;
}

export function planDestination(
  session: Pick<Session, 'role' | 'buildingIds'>,
  plan: PlanCode | null,
): string[] | null {
  if (!plan || session.role !== 'ADMINISTRATOR') return null;
  const buildingId = session.buildingIds[0];
  return buildingId ? ['/building', buildingId, 'billing'] : ['/building', 'new'];
}
