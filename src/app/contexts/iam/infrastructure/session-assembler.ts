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

  return session;
}
