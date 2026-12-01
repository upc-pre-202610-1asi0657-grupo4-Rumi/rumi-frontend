import { EMPTY, Observable, defer, expand, first, switchMap, timeout, timer } from 'rxjs';
import { AuthFacade } from '../../iam/application/auth-facade';
import { Session } from '../../iam/domain/auth';

export function refreshMembership(
  auth: Pick<AuthFacade, 'reissueToken'>,
  buildingId: string,
): Observable<Session> {
  const hasBuilding = (session: Session | null): session is Session =>
    session?.buildingIds.includes(buildingId) === true;
  return defer(() => auth.reissueToken()).pipe(
    expand((session, attempt) =>
      session && !hasBuilding(session) && attempt < 2
        ? timer(1000).pipe(switchMap(() => auth.reissueToken()))
        : EMPTY,
    ),
    first(hasBuilding),
    timeout({ first: 7000 }),
  );
}
