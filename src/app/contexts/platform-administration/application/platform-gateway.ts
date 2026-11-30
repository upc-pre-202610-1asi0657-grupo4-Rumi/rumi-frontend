import { Observable } from 'rxjs';
import { PlatformCommand, PlatformSnapshot, WriteAuthorization } from '../domain/platform';

export abstract class PlatformGateway {
  abstract readonly available: boolean;
  abstract snapshot(): Observable<PlatformSnapshot | null>;
  abstract execute(command: PlatformCommand, authorization: WriteAuthorization): Observable<void>;
}
