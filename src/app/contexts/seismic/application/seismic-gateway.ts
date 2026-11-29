import { Observable } from 'rxjs';
import { RecentEvents } from '../domain/seismic-event';
export abstract class SeismicGateway {
  abstract recent(): Observable<RecentEvents>;
}
