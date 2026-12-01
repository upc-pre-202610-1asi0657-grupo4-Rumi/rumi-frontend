import { HttpClient, HttpErrorResponse, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, map, of, throwError } from 'rxjs';
import { endpoint, inlineHttpErrors } from '../../../core/http/gateway';
import { SeismicRange } from '../domain/seismic-date';
import { SeismicGateway } from '../application/seismic-gateway';
import {
  RecentEventsDto,
  SeismicEventDto,
  assembleRecentEvents,
  assembleSeismicEvent,
  assembleSeismicEvents,
} from './seismic-assembler';

@Injectable({ providedIn: 'root' })
export class HttpSeismicGateway extends SeismicGateway {
  private readonly http = inject(HttpClient);

  override recent() {
    return this.http
      .get<RecentEventsDto>(endpoint('/seismic-events/recent'), {
        params: { limit: 20 },
        context: new HttpContext().set(inlineHttpErrors, true),
      })
      .pipe(map(assembleRecentEvents));
  }

  override history({ from, to }: SeismicRange) {
    return this.http
      .get<SeismicEventDto[]>(endpoint('/seismic-events'), {
        params: { from, to },
        context: new HttpContext().set(inlineHttpErrors, true),
      })
      .pipe(map(assembleSeismicEvents));
  }

  override latest() {
    return this.http
      .get<SeismicEventDto>(endpoint('/seismic-events/latest'), {
        context: new HttpContext().set(inlineHttpErrors, true),
      })
      .pipe(
        map(assembleSeismicEvent),
        catchError((failure: unknown) =>
          failure instanceof HttpErrorResponse && failure.status === 404
            ? of(null)
            : throwError(() => failure),
        ),
      );
  }
}
