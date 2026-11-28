import { Observable, concatMap, first, take, timeout, timer } from 'rxjs';
import { AuthFacade } from '../../iam/application/auth-facade';
import { Session } from '../../iam/domain/auth';

export function refreshMembership(auth: AuthFacade, buildingId: string): Observable<Session> {
  return timer(0, 500).pipe(
    take(11),
    concatMap(() => auth.reissueToken()),
    first((session): session is Session => session?.buildingIds.includes(buildingId) === true),
    timeout({ first: 5500 }),
  );
}
