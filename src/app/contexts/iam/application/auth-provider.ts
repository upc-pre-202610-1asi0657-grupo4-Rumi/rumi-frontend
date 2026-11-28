import { Observable } from 'rxjs';
import { Credentials, Registration, RegistrationRole, Session } from '../domain/auth';

export abstract class AuthProvider {
  abstract signIn(credentials: Credentials): Observable<Session>;
  abstract register(registration: Registration, role: RegistrationRole): Observable<void>;
  abstract reissueToken(session: Session): Observable<Session>;
  abstract forgotPassword(email: string): Observable<string | null>;
  abstract resetPassword(token: string, newPassword: string): Observable<void>;
}
