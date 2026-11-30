import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { DemoRecords } from '../../../core/config/demo-records';
import type { DemoAccess } from '../../../core/auth/demo-access';
import { AuthProvider } from '../application/auth-provider';
import { Credentials, Registration, RegistrationRole, Session } from '../domain/auth';
import { demoAccounts, demoBuildings, demoPassword, DemoAccount } from './demo-accounts';

interface MockAccount extends Omit<DemoAccount, 'label'> {
  password: string;
}

function failure(status: number): Observable<never> {
  return throwError(() => new HttpErrorResponse({ status }));
}

@Injectable()
export class MockAuthProvider extends AuthProvider implements DemoAccess {
  private readonly records = inject(DemoRecords);
  private readonly accounts = new Map<string, MockAccount>(
    demoAccounts.map(({ id, email, role, buildingIds }) => [
      email,
      { id, email, role, buildingIds, password: demoPassword },
    ]),
  );
  private readonly resetLinks = new Map<string, { email: string; expiresAt: number }>();
  readonly options = demoAccounts.map(({ id, label }) => ({ id, label }));

  credentials(id: string): Credentials | undefined {
    const email = demoAccounts.find((account) => account.id === id)?.email;
    const account = email ? this.accounts.get(email) : undefined;
    return account ? { email: account.email, password: account.password } : undefined;
  }

  buildingName(id: string): string | undefined {
    return demoBuildings[id as keyof typeof demoBuildings];
  }

  override signIn({ email, password }: Credentials): Observable<Session> {
    const account = this.accounts.get(email.toLowerCase().trim());
    return account?.password === password ? of(this.issue(account)).pipe(delay(180)) : failure(401);
  }

  override register(registration: Registration, role: RegistrationRole): Observable<void> {
    const email = registration.email.toLowerCase().trim();
    if (this.accounts.has(email)) return failure(409);

    const id = crypto.randomUUID();
    if (role === 'RESIDENT') this.records.write('resident-name.' + id, registration.fullName);
    this.accounts.set(email, {
      id,
      email,
      role,
      buildingIds: [],
      password: registration.password,
    });
    return of(undefined).pipe(delay(180));
  }

  override reissueToken(session: Session): Observable<Session> {
    const account = this.accounts.get(session.email);
    return account?.id === session.userId
      ? of({ ...this.issue(account), authenticatedAt: session.authenticatedAt })
      : failure(401);
  }

  override forgotPassword(email: string): Observable<string | null> {
    const address = email.toLowerCase().trim();
    if (!this.accounts.has(address)) return of(null).pipe(delay(180));

    for (const [token, link] of this.resetLinks) {
      if (link.email === address || link.expiresAt <= Date.now()) this.resetLinks.delete(token);
    }
    const token = crypto.randomUUID();
    this.resetLinks.set(token, { email: address, expiresAt: Date.now() + 30 * 60_000 });
    return of(token).pipe(delay(180));
  }

  override resetPassword(token: string, newPassword: string): Observable<void> {
    const link = this.resetLinks.get(token);
    if (!link || link.expiresAt <= Date.now()) return failure(400);

    const account = this.accounts.get(link.email);
    if (!account) return failure(400);

    this.resetLinks.delete(token);
    this.accounts.set(account.email, { ...account, password: newPassword });
    return of(undefined).pipe(delay(180));
  }

  private issue(account: MockAccount): Session {
    const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
    return {
      userId: account.id,
      email: account.email,
      role: account.role,
      buildingIds: this.records.membership(account.id, account.buildingIds),
      expiresAt,
      authenticatedAt: Date.now(),
      token: 'mock-' + crypto.randomUUID(),
    };
  }
}
