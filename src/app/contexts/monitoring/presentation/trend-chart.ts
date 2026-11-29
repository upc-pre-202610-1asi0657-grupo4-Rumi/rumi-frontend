import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, effect, inject, input, viewChild } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import type { Chart } from 'chart.js';
import { Languages } from '../../../core/i18n/language';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { Trend } from '../domain/trend';

@Component({
  selector: 'rumi-trend-chart',
  imports: [TranslatePipe, DecimalPipe, LimaTime],
  template: `
    <figure class="stack">
      <figcaption>
        <strong>{{ titleKey() | translate }}</strong>
      </figcaption>
      <div class="chart-frame">
        <canvas #canvas role="img" [attr.aria-label]="titleKey() | translate"></canvas>
      </div>
      <details>
        <summary>{{ 'dashboard.table' | translate }}</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">{{ 'dashboard.date' | translate }}</th>
              <th scope="col">{{ titleKey() | translate }}</th>
            </tr>
          </thead>
          <tbody>
            @for (item of trend().readings; track item.timestamp) {
              <tr>
                <td><rumi-lima-time [value]="item.timestamp" /></td>
                <td>{{ item[metric()] | number: '1.1-3' : language.locale() }}</td>
              </tr>
            }
          </tbody>
        </table>
      </details>
    </figure>
  `,
  styles: [
    'figure { margin: 0; }',
    'table { width: 100%; border-spacing: 0.5rem; text-align: start; }',
    'th { text-align: start; }',
  ],
})
export class TrendChart {
  readonly trend = input.required<Trend>();
  readonly metric = input.required<'frequency' | 'drift'>();
  protected readonly titleKey = () => 'dashboard.' + this.metric();
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly translate = inject(TranslateService);
  protected readonly language = inject(Languages);

  constructor() {
    effect((cleanup) => {
      const context = this.canvas()?.nativeElement.getContext('2d');
      if (!context) return;
      const locale = this.language.locale();
      const data = this.trend();
      const metric = this.metric();
      const labels = {
        reading: this.translate.instant('dashboard.reading'),
        baseline: this.translate.instant('dashboard.baseline'),
      };
      let disposed = false;
      let chart: Chart | undefined;
      void import('./trend-chart-renderer')
        .then(({ renderTrend }) => {
          if (!disposed) chart = renderTrend(context, data, metric, locale, labels);
        })
        .catch(() => undefined);
      cleanup(() => {
        disposed = true;
        chart?.destroy();
      });
    });
  }
}
