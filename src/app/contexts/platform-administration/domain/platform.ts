export interface PlatformBuilding {
  id: string;
  name: string;
  status: 'ACTIVE' | 'SUSPENDED';
  administratorId: string;
}
export interface PlatformUser {
  id: string;
  name: string;
  role: 'ADMINISTRATOR' | 'RESIDENT';
  status: 'ACTIVE' | 'REVOKED';
}
export interface PlatformSubscription {
  id: string;
  buildingId: string;
  plan: 'ANNUAL' | 'MONTHLY';
  status: 'ACTIVE' | 'PENDING_PAYMENT';
}
export type PlatformAction = 'suspend' | 'activate' | 'changeAdmin' | 'revoke' | 'restore';
export interface AuditEntry {
  id: string;
  actor: string;
  action: PlatformAction | 'openSupport' | 'closeSupport';
  target: string;
  reason: string;
  occurredAt: string;
}
export interface PlatformSnapshot {
  buildings: PlatformBuilding[];
  users: PlatformUser[];
  subscriptions: PlatformSubscription[];
  audit: AuditEntry[];
}
export interface SupportAccess {
  buildingId: string;
  reason: string;
  expiresAt: string;
}

export interface SupportSession extends SupportAccess {
  activeSensors: number;
  totalSensors: number;
  openAlerts: number;
}
