import { inject, Injectable } from '@angular/core';
import { Observable, of, tap } from 'rxjs';
import { Credentials, Registration, RegistrationRole, Session } from '../domain/auth';
import { AuthProvider } from './auth-provider';
import { SessionStore } from '../../../core/auth/session-store';

@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly provider = inject(AuthProvider);
  private readonly store = inject(SessionStore);
  readonly session = this.store.session;

  signIn(credentials: Credentials): Observable<Session> {
    return this.provider.signIn(credentials).pipe(tap((session) => this.store.set(session)));
  }

  register(registration: Registration, role: RegistrationRole): Observable<void> {
    return this.provider.register(registration, role);
  }

  reissueToken(): Observable<Session | null> {
    const current = this.store.current();
    if (!current) return of(null);
    return this.provider.reissueToken(current).pipe(
      tap((session) => {
        if (this.store.session()?.token === current.token) this.store.set(session);
      }),
    );
  }

  forgotPassword(email: string): Observable<string | null> {
    return this.provider.forgotPassword(email);
  }

  resetPassword(token: string, password: string): Observable<void> {
    return this.provider.resetPassword(token, password);
  }

  signOut(): void {
    this.store.set(null);
  }
}
