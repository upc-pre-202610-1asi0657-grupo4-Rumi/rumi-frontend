export const platformRoles = ['PLATFORM_ADMIN', 'PLATFORM_SUPPORT'] as const;
export const roles = ['ADMINISTRATOR', 'RESIDENT', ...platformRoles] as const;
export type PlatformRole = (typeof platformRoles)[number];

export function isPlatformRole(role: Role): role is PlatformRole {
  return role === 'PLATFORM_ADMIN' || role === 'PLATFORM_SUPPORT';
}
export type Role = (typeof roles)[number];
export type RegistrationRole = Exclude<Role, PlatformRole>;

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  fullName: string;
}

export interface Session {
  userId: string;
  email: string;
  role: Role;
  token: string;
  expiresAt: string;
  authenticatedAt?: number;
  buildingIds: readonly string[];
}

export const roleHome: Record<Role, string> = {
  ADMINISTRATOR: '/building',
  RESIDENT: '/resident',
  PLATFORM_ADMIN: '/platform',
  PLATFORM_SUPPORT: '/platform',
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && roles.some((role) => role === value);
}

export function isCurrentSession(value: unknown, now = Date.now()): value is Session {
  if (typeof value !== 'object' || value === null) return false;

  const session = value as Partial<Session>;
  return (
    typeof session.userId === 'string' &&
    session.userId.length > 0 &&
    typeof session.email === 'string' &&
    isRole(session.role) &&
    typeof session.token === 'string' &&
    session.token.length > 0 &&
    typeof session.expiresAt === 'string' &&
    Date.parse(session.expiresAt) > now &&
    Array.isArray(session.buildingIds) &&
    session.buildingIds.every((id: unknown) => typeof id === 'string')
  );
}

export function returnUrlForRole(url: string | null, role: Role): string {
  if (url === '/invitation') return url;
  const home = roleHome[role];
  if (!url || /^\/\/|[\\\u0000-\u001f]/.test(url)) return home;

  const path = url.split(/[?#]/, 1)[0];
  if (!isPlatformRole(role) && /^\/alerts\/[^/]+$/.test(path)) return url;
  return path === home || path.startsWith(home + '/') ? url : home;
}
