import { DatePipe } from '@angular/common';
import {
  CategoryScale,
  Chart,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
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

export function renderTrend(
  context: CanvasRenderingContext2D,
  data: Trend,
  metric: 'frequency' | 'drift',
  locale: string,
  labels: { reading: string; baseline: string },
): Chart {
  const date = new DatePipe(locale);
  const baseline = metric === 'frequency' ? data.frequencyBaseline : data.driftBaseline;
  return new Chart(context, {
    type: 'line',
    data: {
      labels: data.readings.map((item) => date.transform(item.timestamp, 'dd/MM', '-0500') ?? ''),
      datasets: [
        {
          label: labels.reading,
          data: data.readings.map((item) => item[metric]),
          borderColor: '#124b4d',
          backgroundColor: '#124b4d',
          borderWidth: 2,
          tension: 0.22,
        },
        {
          label: labels.baseline,
          data: data.readings.map(() => baseline),
          borderColor: '#607a7b',
          borderDash: [5, 4],
          pointRadius: 0,
          borderWidth: 1.5,
        },
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, animation: false, locale },
  });
}
