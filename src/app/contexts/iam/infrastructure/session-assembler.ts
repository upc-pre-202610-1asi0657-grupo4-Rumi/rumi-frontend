import { isCurrentSession, Session } from '../domain/auth';

export interface AuthenticationResponse {
  userId: string;
  email: string;
  role: string;
  token: string;
  tokenType: string;
  expiresAt: string;
  buildingIds: string[];
}

export function assembleSession(response: AuthenticationResponse): Session {
  const { userId, email, role, token, expiresAt, buildingIds } = response;
  const session = { userId, email, role, token, expiresAt, buildingIds };

  if (response.tokenType !== 'Bearer' || !isCurrentSession(session)) {
    throw new Error('Invalid authentication response');
  }

  const payload = token.split('.')[1];
  if (!payload) return session;
  try {
    const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as {
      auth_time?: unknown;
    };
    return typeof claims.auth_time === 'number' && Number.isFinite(claims.auth_time)
      ? { ...session, authenticatedAt: claims.auth_time }
      : session;
  } catch {
    return session;
  }
}
