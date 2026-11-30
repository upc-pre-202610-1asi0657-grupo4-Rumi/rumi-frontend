import { RegistrationRole, Role } from '../../iam/domain/auth';

export const subscriptionStatuses = ['ACTIVE', 'PENDING_PAYMENT', 'EXPIRED', 'CANCELLED'] as const;
export type SubscriptionStatus = (typeof subscriptionStatuses)[number];

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  status: 'ACTIVE' | 'SUSPENDED' | 'INVITED' | 'ANONYMIZED' | 'EXPIRED';
  buildingIds: string[];
  activeSubscription?: boolean;
  createdAt: string;
  lastAccessAt: string | null;
  sessionsRevokedAt?: string;
  supportExpiresAt: string | null;
  smsConsent: boolean;
}

export type UserSort = 'createdAt' | 'lastAccessAt' | 'subscription';

export interface UserDirectoryQuery {
  q?: string;
  role?: string;
  status?: string;
  subscribed?: boolean;
  sort?: UserSort;
  descending?: boolean;
  page: number;
  size: number;
}

export interface UserDirectoryPage {
  items: PlatformUser[];
  page: number;
  totalElements: number;
  totalPages: number;
}

export interface PlatformBuilding {
  id: string;
  name: string;
  address: string;
  status: 'ACTIVE' | 'SUSPENDED';
  administratorId: string;
  sensorCount: number;
  residentCount?: number;
  administratorName?: string;
  subscription?: PlatformSubscription | null;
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
  | { type: 'createUser'; fullName: string; email: string; role: RegistrationRole }
  | { type: 'createSupport'; fullName: string; email: string; accessExpiresAt: string }
  | { type: 'editUser'; targetId: string; fullName: string }
  | { type: 'changeRole'; targetId: string; role: RegistrationRole }
  | {
      type:
        | 'suspendUser'
        | 'reactivateUser'
        | 'revokeSessions'
        | 'anonymize'
        | 'sendReset'
        | 'sendInvite'
        | 'removePhone';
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
  | { type: 'sendSms'; previewId: string };

export type PlatformAction = PlatformCommand['type'];

export interface WriteAuthorization {
  reason: string;
  confirm?: true;
  confirmTarget?: string;
}

export interface AuditEntry {
  id: string;
  actorId: string | null;
  actor: string;
  actorRole: Role | null;
  source?: string;
  action: string;
  subjectUserId?: string | null;
  targetId: string | null;
  target: string | null;
  reason: string | null;
  occurredAt: string;
}

export const platformSections = [
  'overview',
  'users',
  'subscriptions',
  'buildings',
  'audit',
  'communications',
  'support',
] as const;
export type PlatformSection = (typeof platformSections)[number];

export interface PlatformSummary {
  users: {
    total: number;
    byRole: Partial<Record<Role, number>>;
    byStatus: Partial<Record<PlatformUser['status'], number>>;
    signupsByMonth: { month: string; count: number }[];
  };
  buildings: { total: number };
  subscriptions: { active: number; expiring: number; pending: number; revenueThisMonth: number };
}

export interface AuditFilters {
  actorId?: string;
  subjectUserId?: string;
  timelineUserId?: string;
  types?: string;
  from?: string;
  to?: string;
  page: number;
  size?: number;
}

export interface AuditPage {
  items: AuditEntry[];
  total: number;
  hasNext: boolean;
}

export const smsTemplates = ['LATEST_EARTHQUAKE', 'DRILL_SCHEDULED', 'CHANNEL_TEST'] as const;
export type SmsTemplateRequest =
  | { template: 'LATEST_EARTHQUAKE' | 'CHANNEL_TEST' }
  | { template: 'DRILL_SCHEDULED'; params: { scheduledAt: string } };

export interface SmsPreview {
  previewId: string;
  text: string;
  length: number;
  recipients: number;
  estimatedCostUsd: number;
  expiresAt: string;
}

export interface SmsCampaign {
  campaignId: string;
  recipients: number;
}

export const maxSupportAccessMs = 90 * 86_400_000;

export function emptyPlatformSnapshot(): PlatformSnapshot {
  return { buildings: [], users: [], subscriptions: [], revenue: [], audit: [] };
}

export interface PlatformSnapshot {
  summary?: PlatformSummary;
  buildings: PlatformBuilding[];
  users: PlatformUser[];
  subscriptions: PlatformSubscription[];
  revenue: { paidAt: string; amount: number }[];
  audit: AuditEntry[];
}
