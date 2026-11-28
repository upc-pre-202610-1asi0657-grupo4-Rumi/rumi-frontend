import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { AuthProvider } from '../application/auth-provider';
import { Credentials, Registration, RegistrationRole, Session } from '../domain/auth';
import { authEndpoints } from './auth-endpoints';
import { assembleSession, AuthenticationResponse } from './session-assembler';

@Injectable()
export class HttpAuthProvider extends AuthProvider {
  private readonly http = inject(HttpClient);

  override signIn(credentials: Credentials): Observable<Session> {
    return this.http
      .post<AuthenticationResponse>(authEndpoints.signIn, credentials)
      .pipe(map(assembleSession));
  }

  override register(registration: Registration, role: RegistrationRole): Observable<void> {
    const url =
      role === 'ADMINISTRATOR'
        ? authEndpoints.registerAdministrator
        : authEndpoints.registerResident;
    return this.http.post<unknown>(url, registration).pipe(map(() => undefined));
  }

  override reissueToken(): Observable<Session> {
    return this.http
      .post<AuthenticationResponse>(authEndpoints.reissueToken, null)
      .pipe(map(assembleSession));
  }

  override forgotPassword(email: string): Observable<null> {
    return this.http.post<void>(authEndpoints.forgotPassword, { email }).pipe(map(() => null));
  }

  override resetPassword(token: string, newPassword: string): Observable<void> {
    return this.http.post<void>(authEndpoints.resetPassword, { token, newPassword });
  }
}
