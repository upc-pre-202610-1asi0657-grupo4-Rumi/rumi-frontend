import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

export function renderSignups(
  context: CanvasRenderingContext2D,
  months: { month: string; count: number }[],
  title: string,
  locale: string,
): Chart {
  const format = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
  return new Chart(context, {
    type: 'bar',
    data: {
      labels: months.map(({ month }) => format.format(new Date(month + '-15T00:00:00Z'))),
      datasets: [
        {
          label: title,
          data: months.map((item) => item.count),
          backgroundColor: '#124b4d',
          borderRadius: 6,
          maxBarThickness: 52,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      locale,
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, ticks: { precision: 0 } },
      },
    },
  });
}
