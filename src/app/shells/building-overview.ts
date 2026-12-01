import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { BuildingGateway } from '../contexts/building-management/application/building-gateway';
import { MonitoringGateway } from '../contexts/monitoring/application/monitoring-gateway';
import { TrendChart } from '../contexts/monitoring/presentation/trend-chart';
import { AlertGateway } from '../contexts/notification/application/alert-gateway';
import { SeismicGateway } from '../contexts/seismic/application/seismic-gateway';
import { SeismicList } from '../contexts/seismic/presentation/seismic-list';
import { loadResource } from '../core/http/resource';
import { DataState } from '../shared/presentation/data-state';
import { LimaTime } from '../shared/presentation/lima-time';

@Component({
  selector: 'rumi-building-overview',
  imports: [
    DataState,
    LimaTime,
    MatButtonModule,
    RouterLink,
    SeismicList,
    TranslatePipe,
    TrendChart,
  ],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <p class="section-label">
          {{ (admin() ? 'roles.building.name' : 'roles.resident.name') | translate }}
        </p>
        <h1>{{ (admin() ? 'roles.building.title' : 'roles.resident.title') | translate }}</h1>
        @if (ready(); as details) {
          <p>{{ details.building.name }}</p>
        }
        @if (demo) {
          <span class="badge">{{ 'common.demoData' | translate }}</span>
        }
      </header>
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
      @if (ready(); as details) {
        <div class="portal-grid">
          <article class="surface-card">
            <h2>{{ 'dashboard.status' | translate }}</h2>
            <strong class="badge" [attr.data-severity]="stateKey() === 'anomaly' ? 'HIGH' : null">
              <span aria-hidden="true">◆</span> {{ 'dashboard.' + stateKey() | translate }}
            </strong>
            <p class="muted">{{ 'dashboard.scope' | translate }}</p>
          </article>
          <article class="surface-card">
            <h2>{{ 'dashboard.activeAlerts' | translate }}</h2>
            <strong class="portal-price">{{ openAlerts().length }}</strong>
            <a mat-stroked-button [routerLink]="[root(), buildingId(), 'alerts']">{{
              'alerts.title' | translate
            }}</a>
          </article>
          @if (admin()) {
            <article class="surface-card">
              <h2>{{ 'dashboard.sensorHealth' | translate }}</h2>
              <strong class="portal-price"
                >{{ activeSensors() }} / {{ details.sensors.length }}</strong
              >
              <p class="muted">{{ 'dashboard.sensorsActive' | translate }}</p>
              <a mat-stroked-button [routerLink]="['/building', buildingId(), 'settings']">{{
                'buildings.settingsTitle' | translate
              }}</a>
            </article>
          }
        </div>
        <div class="dashboard-split">
          <section class="surface-card">
            <h2>{{ 'alerts.title' | translate }}</h2>
            @if (openAlerts().length === 0) {
              <p class="muted">{{ 'dashboard.noOpenAlerts' | translate }}</p>
            }
            <ul class="data-list">
              @for (alert of openAlerts(); track alert.id) {
                <li class="stack">
                  <strong>{{ alert.title }}</strong>
                  <span class="badge" [attr.data-severity]="alert.severity"
                    ><span aria-hidden="true">◆</span
                    >{{ 'alerts.severity.' + alert.severity | translate }}</span
                  >
                  <rumi-lima-time [value]="alert.occurredAt" />
                </li>
              }
            </ul>
          </section>
          <rumi-seismic-list
            [data]="details.seismic"
            [destination]="[root(), buildingId(), 'seismic']"
          />
        </div>
        @if (admin()) {
          <section class="surface-card">
            <h2>{{ 'dashboard.trends' | translate }}</h2>
            @if (details.trend; as trend) {
              <div class="dashboard-split">
                <rumi-trend-chart [trend]="trend" metric="frequency" />
                <rumi-trend-chart [trend]="trend" metric="drift" />
              </div>
            } @else {
              <p>{{ 'dashboard.noTrends' | translate }}</p>
            }
          </section>
        }
      }
    </section>
  `,
})
export class BuildingOverview {
  readonly buildingId = input.required<string>();
  readonly admin = input(false);
  private readonly buildings = inject(BuildingGateway);
  private readonly alerts = inject(AlertGateway);
  private readonly monitoring = inject(MonitoringGateway);
  private readonly seismic = inject(SeismicGateway);
  protected readonly demo = environment.useMocks;
  protected readonly root = computed(() => (this.admin() ? '/building' : '/resident'));
  private readonly request = computed(() => ({ id: this.buildingId(), admin: this.admin() }));
  protected readonly data = loadResource(this.request, ({ id, admin }) =>
    forkJoin({
      building: this.buildings.details(id),
      alerts: this.alerts.list(id),
      seismic: this.seismic.recent(),
      sensors: admin ? this.buildings.sensors(id) : of([]),
      trend: admin ? this.monitoring.trend(id) : of(null),
    }),
  );
  protected readonly ready = computed(() => {
    const state = this.data.state();
    return state.status === 'ready' ? state.data : null;
  });
  protected readonly openAlerts = computed(
    () => this.ready()?.alerts.filter((item) => item.status === 'OPEN') ?? [],
  );
  protected readonly activeSensors = computed(
    () => this.ready()?.sensors.filter((item) => item.status === 'ACTIVE').length ?? 0,
  );
  protected readonly stateKey = computed(() => {
    const data = this.ready();
    if (!data || data.building.status !== 'ACTIVE') return 'notEvaluated';
    const alerts = this.openAlerts();
    if (alerts.some((item) => item.severity === 'HIGH' || item.severity === 'CRITICAL'))
      return 'anomaly';
    return alerts.length || data.sensors.some((item) => item.status !== 'ACTIVE')
      ? 'watch'
      : 'normal';
  });
}
