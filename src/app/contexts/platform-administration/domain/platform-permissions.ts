import { Role } from '../../iam/domain/auth';
import { PlatformAction } from './platform';

export const auditActions: readonly PlatformAction[] = [
  'createUser',
  'createSupport',
  'editUser',
  'changeRole',
  'suspendUser',
  'reactivateUser',
  'revokeSessions',
  'anonymize',
  'sendReset',
  'sendInvite',
  'editSubscription',
  'suspendBuilding',
  'reactivateBuilding',
  'changeAdministrator',
  'sendEmail',
  'sendSms',
];

const supportActions: readonly PlatformAction[] = [
  'editUser',
  'sendInvite',
  'sendReset',
  'sendEmail',
];
const destructiveActions: readonly PlatformAction[] = [
  'suspendUser',
  'suspendBuilding',
  'revokeSessions',
  'anonymize',
];

export function canWritePlatform(role: Role | undefined, action: PlatformAction): boolean {
  return (
    role === 'PLATFORM_ADMIN' || (role === 'PLATFORM_SUPPORT' && supportActions.includes(action))
  );
}

export function requiresConfirmation(action: PlatformAction): boolean {
  return destructiveActions.includes(action);
}
