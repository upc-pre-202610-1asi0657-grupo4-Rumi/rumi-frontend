import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { map, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SessionStore } from '../../../core/auth/session-store';
import { loadResource } from '../../../core/http/resource';
import { Languages } from '../../../core/i18n/language';
import { DataState } from '../../../shared/presentation/data-state';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { SeismicGateway } from '../application/seismic-gateway';
import {
  beginsBeforeRecent,
  eventsInRange,
  limaDay,
  SeismicFilter,
  seismicRange,
} from '../domain/seismic-date';
import { SeismicEvent } from '../domain/seismic-event';
import { SeismicResults } from './seismic-results';
import { departmentLabel, depthLabel, hasEpicenter, SeismicMagnitude } from './seismic-display';

@Component({
  selector: 'rumi-seismic-page',
  imports: [DecimalPipe, TranslatePipe, DataState, LimaTime, SeismicMagnitude, SeismicResults],
  templateUrl: './seismic-page.html',
  styleUrl: './seismic-page.scss',
})
export class SeismicPage {
  private readonly api = inject(SeismicGateway);
  private readonly session = inject(SessionStore).session;
  protected readonly languages = inject(Languages);
  protected readonly presets = ['recent', 'today', 'yesterday', 'week'] as const;
  protected readonly filter = signal<SeismicFilter>({ kind: 'recent' });
  protected readonly range = computed(() => seismicRange(this.filter()));
  protected readonly maxDay = () => limaDay(new Date());
  protected readonly chosenDay = computed(() => {
    const filter = this.filter();
    return filter.kind === 'day' ? filter.day : '';
  });
  protected readonly selection = signal<{ id: string } | null>(null);
  protected readonly department = departmentLabel;
  protected readonly depthClass = depthLabel;
  protected readonly hasEpicenter = hasEpicenter;

  protected readonly recent = loadResource(signal(true), () => this.api.recent());
  protected readonly feed = computed(() => {
    const state = this.recent.state();
    return state.status === 'ready' ? state.data : null;
  });
  protected readonly historyRange = computed(() =>
    !environment.useMocks || this.session()?.role === 'ADMINISTRATOR' ? this.range() : null,
  );
  protected readonly history = loadResource(this.historyRange, (range) =>
    range ? this.api.history(range).pipe(map((events) => ({ range, events }))) : of(null),
  );
  protected readonly results = computed(() => {
    const historyRange = this.historyRange();
    if (historyRange) {
      const state = this.history.state();
      return state.status === 'ready' && state.data?.range === historyRange
        ? state.data.events
        : null;
    }
    const events = this.feed()?.events;
    const range = this.range();
    return events && range ? eventsInRange(events, range) : (events ?? null);
  });
  protected readonly featured = computed(() => this.results()?.slice(0, 3) ?? []);
  protected readonly limitedHistory = computed(() => {
    const range = this.range();
    return (
      environment.useMocks &&
      this.session()?.role === 'RESIDENT' &&
      !!range &&
      beginsBeforeRecent(this.feed()?.events.at(-1), range)
    );
  });

  protected setFilter(filter: SeismicFilter): void {
    this.selection.set(null);
    this.filter.set(filter);
  }

  protected chooseDay(day: string): void {
    if (!day) {
      this.setFilter({ kind: 'recent' });
    } else if (/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(day) && day <= this.maxDay()) {
      this.setFilter({ kind: 'day', day });
    }
  }

  protected select(event: SeismicEvent): void {
    if (hasEpicenter(event)) this.selection.set({ id: event.id });
  }
}
