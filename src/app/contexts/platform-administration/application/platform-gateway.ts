import { Observable } from 'rxjs';
import {
  PlatformAction,
  PlatformSnapshot,
  SupportAccess,
  SupportSession,
} from '../domain/platform';

export abstract class PlatformGateway {
  abstract readonly available: boolean;
  abstract snapshot(): Observable<PlatformSnapshot | null>;
  abstract change(
    action: PlatformAction,
    id: string,
    reason: string,
    administratorId?: string,
  ): Observable<void>;
  abstract support(): Observable<SupportSession | null>;
  abstract openSupport(id: string, reason: string): Observable<SupportAccess>;
  abstract closeSupport(): Observable<void>;
}
