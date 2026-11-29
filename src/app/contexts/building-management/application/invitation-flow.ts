import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';
import { errorKey } from '../../../core/http/error-copy';
import { Membership } from '../domain/building';

export function tokenFromFragment(fragment: string | null): string | null {
  const params = new URLSearchParams(fragment?.replace(/^#/, '') ?? '');
  const values = params.getAll('token');
  const token = values[0];
  return values.length === 1 && token.length <= 512 && /^[^\s\u0000-\u001f]+$/.test(token)
    ? token
    : null;
}

export function invitationError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 403:
        return 'join.role';
      case 404:
        return 'join.notFound';
      case 409:
        return 'join.used';
      case 410:
        return 'join.expired';
      default:
        break;
    }
  }
  return errorKey(error);
}

@Injectable({ providedIn: 'root' })
export class InvitationFlow {
  private readonly token = signal<string | null>(null);
  private readonly accepted = signal<{ userId: string; membership: Membership } | null>(null);
  readonly hasToken = computed(() => this.token() !== null);

  capture(fragment: string | null): boolean {
    const token = tokenFromFragment(fragment);
    if (!token) return false;
    this.accepted.set(null);
    this.token.set(token);
    return true;
  }

  pending(): string | null {
    return this.token();
  }

  complete(userId: string, membership: Membership): void {
    this.token.set(null);
    this.accepted.set({ userId, membership });
  }

  membershipFor(userId: string | undefined): Membership | null {
    const accepted = this.accepted();
    return accepted && accepted.userId === userId ? accepted.membership : null;
  }

  clear(): void {
    this.token.set(null);
    this.accepted.set(null);
  }
}
