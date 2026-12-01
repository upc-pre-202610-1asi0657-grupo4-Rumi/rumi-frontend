import { AuditFilters, PlatformAction } from './platform';

const iamActions: readonly PlatformAction[] = [
  'suspendUser',
  'reactivateUser',
  'revokeSessions',
  'createUser',
  'createSupport',
  'editUser',
  'removePhone',
  'changeRole',
  'anonymize',
  'sendReset',
  'sendInvite',
  'sendEmail',
  'sendSms',
];

export function isIamAction(action: PlatformAction): boolean {
  return iamActions.includes(action);
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isPlatformId(id: string): boolean {
  return uuid.test(id);
}

export function validAuditFilters({ from, to, page, size = 20 }: AuditFilters): boolean {
  return (
    Number.isInteger(page) &&
    page >= 0 &&
    Number.isInteger(size) &&
    size >= 1 &&
    size <= 100 &&
    (!from || Number.isFinite(Date.parse(from))) &&
    (!to || Number.isFinite(Date.parse(to))) &&
    (!from || !to || Date.parse(from) < Date.parse(to))
  );
}

export const timelineEvents = {
  USER_REGISTERED: 'access',
  USER_SIGNED_IN: 'access',
  BUILDING_REGISTERED: 'building',
  RESIDENT_JOINED_BUILDING: 'building',
  INVITATION_CREATED: 'building',
  SUBSCRIPTION_CHANGED: 'money',
  PAYMENT_RECORDED: 'money',
  ALERT_ACKNOWLEDGED: 'alert',
  ALERT_RESOLVED: 'alert',
} as const;

export const iamAuditActions = [
  'suspendUser',
  'reactivateUser',
  'revokeSessions',
  'supportExpired',
  'createUser',
  'editUser',
  'changeRole',
  'anonymize',
  'sendInvite',
  'sendReset',
  'createSupport',
  'sendEmail',
  'sendSms',
];
