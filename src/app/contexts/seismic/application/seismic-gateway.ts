import { Observable } from 'rxjs';
import { RecentEvents, SeismicEvent } from '../domain/seismic-event';
export abstract class SeismicGateway {
  abstract recent(): Observable<RecentEvents>;
  abstract latest(): Observable<SeismicEvent | null>;
}
