import { Observable } from 'rxjs';
import { SeismicRange } from '../domain/seismic-date';
import { RecentEvents, SeismicEvent } from '../domain/seismic-event';
export abstract class SeismicGateway {
  abstract recent(): Observable<RecentEvents>;
  abstract history(range: SeismicRange): Observable<SeismicEvent[]>;
  abstract latest(): Observable<SeismicEvent | null>;
}
