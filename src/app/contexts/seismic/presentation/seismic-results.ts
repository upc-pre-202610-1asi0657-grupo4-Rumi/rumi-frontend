import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Languages } from '../../../core/i18n/language';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { SeismicEvent } from '../domain/seismic-event';
import { EventMap } from './event-map';
import { departmentLabel, depthLabel, hasEpicenter, SeismicMagnitude } from './seismic-display';

@Component({
  selector: 'rumi-seismic-results',
  imports: [DecimalPipe, NgTemplateOutlet, TranslatePipe, LimaTime, SeismicMagnitude, EventMap],
  templateUrl: './seismic-results.html',
  styleUrl: './seismic-results.scss',
})
export class SeismicResults {
  readonly events = input.required<SeismicEvent[]>();
  readonly selection = input<{ id: string } | null>(null);
  readonly selected = output<SeismicEvent>();
  protected readonly languages = inject(Languages);
  protected readonly department = departmentLabel;
  protected readonly depthClass = depthLabel;
  protected readonly hasEpicenter = hasEpicenter;
  protected readonly hasMapPoints = computed(() => this.events().some(hasEpicenter));

  protected select(event: SeismicEvent): void {
    if (hasEpicenter(event)) this.selected.emit(event);
  }
}
