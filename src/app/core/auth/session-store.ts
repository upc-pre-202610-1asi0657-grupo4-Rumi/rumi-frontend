import { Injectable, signal } from '@angular/core';
import { isCurrentSession, Session } from '../../contexts/iam/domain/auth';

const storageKey = 'rumi.session';

function restoreSession(): Session | null {
  try {
    const stored = sessionStorage.getItem(storageKey);
    const data: unknown = stored === null ? null : JSON.parse(stored);
    if (isCurrentSession(data)) return data;
    sessionStorage.removeItem(storageKey);
  } catch {
    // Session storage may be unavailable or the saved value malformed.
  }
  return null;
}

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly state = signal<Session | null>(restoreSession());
  readonly session = this.state.asReadonly();

  current(): Session | null {
    const session = this.state();
    if (isCurrentSession(session)) return session;
    if (session) this.set(null);
    return null;
  }

  set(session: Session | null): void {
    this.state.set(session);
    try {
      if (session) sessionStorage.setItem(storageKey, JSON.stringify(session));
      else sessionStorage.removeItem(storageKey);
    } catch {
      // The in-memory session remains usable in this tab.
    }
  }
}
