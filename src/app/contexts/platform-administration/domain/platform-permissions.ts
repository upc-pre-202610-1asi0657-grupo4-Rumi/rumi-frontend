import { Role } from '../../iam/domain/auth';
import { PlatformAction } from './platform';

export const auditActions: readonly PlatformAction[] = [
  'createUser',
  'createSupport',
  'editUser',
  'removePhone',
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
  'removePhone',
  'sendInvite',
  'sendReset',
  'sendEmail',
];
const destructiveActions: readonly PlatformAction[] = [
  'suspendUser',
  'suspendBuilding',
  'revokeSessions',
  'anonymize',
  'changeAdministrator',
];

export const platformReasonMin = 10;
export const platformReasonMax = 500;

export function validPlatformReason(reason: string): boolean {
  const length = reason.trim().length;
  return length >= platformReasonMin && length <= platformReasonMax;
}

export function canWritePlatform(role: Role | undefined, action: PlatformAction): boolean {
  return (
    role === 'PLATFORM_ADMIN' || (role === 'PLATFORM_SUPPORT' && supportActions.includes(action))
  );
}

export function requiresConfirmation(action: PlatformAction): boolean {
  return destructiveActions.includes(action);
}
