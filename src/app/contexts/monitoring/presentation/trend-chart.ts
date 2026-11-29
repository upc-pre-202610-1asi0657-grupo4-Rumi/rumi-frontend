import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, ElementRef, effect, inject, input, viewChild } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import {
  Chart,
  CategoryScale,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Languages } from '../../../core/i18n/language';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { Trend } from '../domain/trend';

Chart.register(
  CategoryScale,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
);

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
      const date = new DatePipe(locale);
      const chart = new Chart(context, {
        type: 'line',
        data: {
          labels: data.readings.map(
            (item) => date.transform(item.timestamp, 'dd/MM', '-0500') ?? '',
          ),
          datasets: [
            {
              label: this.translate.instant('dashboard.reading'),
              data: data.readings.map((item) => item[metric]),
              borderColor: '#124b4d',
              backgroundColor: '#124b4d',
              borderWidth: 2,
              tension: 0.22,
            },
            {
              label: this.translate.instant('dashboard.baseline'),
              data: data.readings.map(() =>
                metric === 'frequency' ? data.frequencyBaseline : data.driftBaseline,
              ),
              borderColor: '#607a7b',
              borderDash: [5, 4],
              pointRadius: 0,
              borderWidth: 1.5,
            },
          ],
        },
        options: { responsive: true, maintainAspectRatio: false, animation: false, locale },
      });
      cleanup(() => chart.destroy());
    });
  }
}
