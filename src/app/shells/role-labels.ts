import { Role } from '../contexts/iam/domain/auth';

export const roleLabels: Record<Role, 'building' | 'resident' | 'platform'> = {
  ADMINISTRATOR: 'building',
  RESIDENT: 'resident',
  PLATFORM_ADMIN: 'platform',
  PLATFORM_SUPPORT: 'platform',
};
