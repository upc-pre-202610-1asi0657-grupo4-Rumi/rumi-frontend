import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, ElementRef, effect, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import type { Chart } from 'chart.js';
import { Languages } from '../../../core/i18n/language';
import { roles } from '../../iam/domain/auth';
import { PlatformOperations } from './platform-operations';

const panels = ['users', 'subscriptions', 'buildings', 'audit', 'communications'] as const;

@Component({
  selector: 'rumi-platform-overview',
  imports: [CurrencyPipe, DecimalPipe, DatePipe, RouterLink, TranslatePipe],
  template: `
    <section
      class="platform-totals overview-totals"
      [attr.aria-label]="'platform.metrics' | translate"
    >
      <article class="surface-card platform-total">
        <span>{{ 'platform.users' | translate }}</span><strong>{{
          totalUsers() | number: '1.0-0' : locale()
        }}</strong>
      </article>
      <article class="surface-card platform-total">
        <span>{{ 'platform.buildings' | translate }}</span><strong>{{
          snapshot()?.buildings?.length ?? 0
        }}</strong>
      </article>
      <article class="surface-card platform-total">
        <span>{{ 'platform.activeSubscriptions' | translate }}</span><strong>{{ active() }}</strong>
      </article>
      <article class="surface-card platform-total">
        <span>{{ 'platform.dueSoon' | translate }}</span><strong>{{ due() }}</strong>
      </article>
      <article class="surface-card platform-total revenue">
        <span>{{ 'platform.monthlyRevenue' | translate }}</span><strong>{{
          revenue() | currency: 'PEN' : 'S/ ' : '1.2-2' : locale()
        }}</strong>
      </article>
    </section>
    <div class="platform-overview-grid">
      <section class="surface-card">
        <h2>{{ 'platform.monthlySignups' | translate }}</h2>
        <div class="chart-frame">
          <canvas
            #graph
            role="img"
            [attr.aria-label]="'platform.monthlySignups' | translate"
          ></canvas>
        </div>
        <details class="chart-data">
          <summary>{{ 'dashboard.table' | translate }}</summary>
          <table class="platform-table">
            <thead>
              <tr>
                <th scope="col">{{ 'platform.month' | translate }}</th>
                <th scope="col">{{ 'platform.signups' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (item of months(); track item.month) {
                <tr>
                  <th scope="row">
                    {{ item.month + '-15' | date: 'MMMM yyyy' : 'UTC' : locale() }}
                  </th>
                  <td>{{ item.count }}</td>
                </tr>
              }
            </tbody>
          </table>
        </details>
      </section>
      <div class="stack">
        <section class="surface-card">
          <h2>{{ 'platform.usersByRole' | translate }}</h2>
          <dl class="platform-definition role-totals">
            @for (role of roleCounts(); track role.value) {
              <dt>{{ 'platform.role.' + role.value | translate }}</dt>
              <dd>{{ role.count }}</dd>
            }
          </dl>
        </section>
        <section class="surface-card">
          <h2>{{ 'platform.statusSummary' | translate }}</h2>
          <dl class="platform-definition role-totals">
            @for (status of userStatuses(); track status.key) {
              <dt>{{ 'platform.status.' + status.key | translate }}</dt>
              <dd>{{ status.count }}</dd>
            }
          </dl>
        </section>
        <section class="surface-card">
          <h2>{{ 'platform.quickLinks' | translate }}</h2>
          <div class="platform-quick-links">
            @for (panel of panels; track panel) {
              <a [routerLink]="['/platform', panel]"
                >{{ 'platform.' + panel | translate }} <span aria-hidden="true">→</span></a
              >
            }
          </div>
        </section>
      </div>
    </div>
  `,
})
export class PlatformOverview {
  private readonly snapshot = inject(PlatformOperations).snapshot;
  protected readonly summary = computed(() => this.snapshot()?.summary);
  protected readonly locale = inject(Languages).locale;
  protected readonly panels = panels;
  private readonly translate = inject(TranslateService);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('graph');
  protected readonly totalUsers = computed(() => this.summary()?.users.total ?? 0);
  protected readonly roleCounts = computed(() =>
    roles.map((value) => ({
      value,
      count: this.summary()?.users.byRole[value] ?? 0,
    })),
  );
  protected readonly userStatuses = computed(() =>
    Object.entries(this.summary()?.users.byStatus ?? {}).map(([key, count]) => ({ key, count })),
  );
  protected readonly active = computed(() => this.summary()?.subscriptions.active ?? 0);
  protected readonly due = computed(() => this.summary()?.subscriptions.expiring ?? 0);
  protected readonly revenue = computed(() => this.summary()?.subscriptions.revenueThisMonth ?? 0);
  protected readonly months = computed(() => this.summary()?.users.signupsByMonth ?? []);

  constructor() {
    effect((cleanup) => {
      const context = this.canvas()?.nativeElement.getContext('2d');
      if (!context) return;
      const locale = this.locale();
      const months = this.months();
      const title = this.translate.instant('platform.signups');
      let stopped = false;
      let chart: Chart | undefined;
      void import('./signup-chart-renderer')
        .then(({ renderSignups }) => {
          if (!stopped) chart = renderSignups(context, months, title, locale);
        })
        .catch(() => undefined);
      cleanup(() => {
        stopped = true;
        chart?.destroy();
      });
    });
  }
}
