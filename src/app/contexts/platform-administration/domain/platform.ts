import { Role } from '../../iam/domain/auth';

export const subscriptionStatuses = ['ACTIVE', 'PENDING_PAYMENT', 'EXPIRED', 'CANCELLED'] as const;
export type SubscriptionStatus = (typeof subscriptionStatuses)[number];

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  status: 'ACTIVE' | 'SUSPENDED' | 'INVITED' | 'ANONYMIZED';
  buildingIds: string[];
  createdAt: string;
  lastAccessAt: string | null;
  sessionsRevokedAt?: string;
  supportExpiresAt: string | null;
  smsConsent: boolean;
}

export interface PlatformBuilding {
  id: string;
  name: string;
  address: string;
  status: 'ACTIVE' | 'SUSPENDED';
  administratorId: string;
  sensorCount: number;
}

export interface PlatformSubscription {
  id: string;
  buildingId: string;
  plan: 'ANNUAL' | 'MONTHLY';
  status: SubscriptionStatus;
  startsAt: string | null;
  expiresAt: string | null;
  amount: number;
  paymentMethod: 'master' | 'visa' | 'yape' | null;
}

export type PlatformCommand =
  | { type: 'createUser'; name: string; email: string; role: Exclude<Role, 'PLATFORM_SUPPORT'> }
  | { type: 'createSupport'; name: string; email: string; expiresAt: string }
  | { type: 'editUser'; targetId: string; name: string; phone: string }
  | { type: 'changeRole'; targetId: string; role: Role; expiresAt: string | null }
  | {
      type:
        | 'suspendUser'
        | 'reactivateUser'
        | 'revokeSessions'
        | 'anonymize'
        | 'sendReset'
        | 'sendInvite';
      targetId: string;
    }
  | {
      type: 'editSubscription';
      targetId: string;
      status: SubscriptionStatus;
      startsAt: string | null;
      expiresAt: string | null;
    }
  | { type: 'suspendBuilding' | 'reactivateBuilding'; targetId: string }
  | { type: 'changeAdministrator'; targetId: string; administratorId: string }
  | { type: 'sendEmail'; targetId: string; subject: string; body: string; attachment: File | null }
  | { type: 'sendSms'; body: string };

export type PlatformAction = PlatformCommand['type'];

export interface WriteAuthorization {
  reason: string;
  confirmation: string;
}

export interface AuditEntry {
  id: string;
  actorId: string;
  actor: string;
  actorRole: 'PLATFORM_ADMIN' | 'PLATFORM_SUPPORT';
  action: PlatformAction;
  targetId: string | null;
  target: string | null;
  reason: string;
  occurredAt: string;
}

export function smsAudience(state: PlatformSnapshot): PlatformUser[] {
  return state.users.filter((user) => user.status === 'ACTIVE' && user.smsConsent);
}

export interface PlatformSnapshot {
  buildings: PlatformBuilding[];
  users: PlatformUser[];
  subscriptions: PlatformSubscription[];
  revenue: { paidAt: string; amount: number }[];
  audit: AuditEntry[];
}
