import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { forkJoin, map, timer, of } from 'rxjs';
import { actionState, loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { confirmDecision } from '../../../shared/presentation/decision-dialog';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { PlatformGateway } from '../application/platform-gateway';
import { PlatformAction, PlatformSnapshot } from '../domain/platform';

@Component({
  selector: 'rumi-platform-page',
  imports: [
    DataState,
    LimaTime,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    TranslatePipe,
  ],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <p class="section-label">{{ 'roles.platform.name' | translate }}</p>
        <h1>{{ 'platform.' + section | translate }}</h1>
      </header>
      @if (!api.available) {
        <article class="surface-card">
          <p>{{ 'platform.unavailable' | translate }}</p>
        </article>
      } @else {
        <span class="badge">{{ 'common.demoData' | translate }}</span>
        <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
        @if (task.failure()) {
          <p role="alert" class="inline-feedback">{{ task.failure() | translate }}</p>
        }
        @if (ready(); as state) {
          @switch (section) {
            @case ('overview') {
              <div class="portal-grid">
                <article class="surface-card">
                  <h2>{{ 'platform.buildings' | translate }}</h2>
                  <strong class="portal-price">{{ state.buildings.length }}</strong>
                </article>
                <article class="surface-card">
                  <h2>{{ 'platform.users' | translate }}</h2>
                  <strong class="portal-price">{{ state.users.length }}</strong>
                </article>
                <article class="surface-card">
                  <h2>{{ 'platform.subscriptions' | translate }}</h2>
                  <strong class="portal-price">{{ state.subscriptions.length }}</strong>
                </article>
              </div>
            }
            @case ('buildings') {
              <div class="portal-grid">
                @for (building of state.buildings; track building.id) {
                  <article class="surface-card">
                    <h2>{{ building.name }}</h2>
                    <span class="badge">{{
                      'platform.status.' + building.status | translate
                    }}</span>
                    <p>
                      {{ 'platform.administrator' | translate }} ·
                      {{ nameForAdmin(state, building.administratorId) }}
                    </p>
                    <div class="row-actions">
                      <button
                        mat-stroked-button
                        type="button"
                        [disabled]="task.running()"
                        (click)="
                          change(building.status === 'ACTIVE' ? 'suspend' : 'activate', building.id)
                        "
                      >
                        {{
                          (building.status === 'ACTIVE'
                            ? 'platform.action.suspend'
                            : 'platform.action.activate'
                          ) | translate
                        }}
                      </button>
                    </div>
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>{{ 'platform.administrator' | translate }}</mat-label>
                      <mat-select (selectionChange)="chooseAdmin(building.id, $event.value)">
                        @for (user of state.users; track user.id) {
                          @if (
                            user.role === 'ADMINISTRATOR' &&
                            user.status === 'ACTIVE' &&
                            user.id !== building.administratorId
                          ) {
                            <mat-option [value]="user.id">{{ user.name }}</mat-option>
                          }
                        }
                      </mat-select>
                    </mat-form-field>
                    <button
                      mat-stroked-button
                      type="button"
                      [disabled]="task.running() || !selectedAdmins()[building.id]"
                      (click)="change('changeAdmin', building.id, selectedAdmins()[building.id])"
                    >
                      {{ 'platform.action.changeAdmin' | translate }}
                    </button>
                  </article>
                }
              </div>
            }
            @case ('users') {
              <div class="portal-grid">
                @for (user of state.users; track user.id) {
                  <article class="surface-card">
                    <h2>{{ user.name }}</h2>
                    <p>{{ 'platform.role.' + user.role | translate }}</p>
                    <span class="badge">{{ 'platform.status.' + user.status | translate }}</span>
                    <button
                      mat-stroked-button
                      type="button"
                      [disabled]="task.running()"
                      (click)="change(user.status === 'ACTIVE' ? 'revoke' : 'restore', user.id)"
                    >
                      {{
                        (user.status === 'ACTIVE'
                          ? 'platform.action.revoke'
                          : 'platform.action.restore'
                        ) | translate
                      }}
                    </button>
                  </article>
                }
              </div>
            }
            @case ('subscriptions') {
              <div class="portal-grid">
                @for (item of state.subscriptions; track item.id) {
                  <article class="surface-card">
                    <h2>{{ nameForBuilding(state, item.buildingId) }}</h2>
                    <p>{{ 'billing.plan.' + item.plan | translate }}</p>
                    <span class="badge">{{ 'billing.status.' + item.status | translate }}</span>
                  </article>
                }
              </div>
            }
            @case ('audit') {
              <article class="surface-card">
                <h2>{{ 'platform.auditTitle' | translate }}</h2>
                @if (!state.audit.length) {
                  <p>{{ 'platform.noAudit' | translate }}</p>
                }
                <ul class="data-list">
                  @for (item of state.audit; track item.id) {
                    <li class="stack">
                      <strong>{{ 'platform.action.' + item.action | translate }}</strong>
                      <p>{{ item.target }} · {{ item.actor }}</p>
                      <p>{{ item.reason }}</p>
                      <rumi-lima-time [value]="item.occurredAt" />
                    </li>
                  }
                </ul>
              </article>
            }
            @case ('support') {
              <article class="surface-card">
                <p class="status-note">{{ 'platform.supportPolicy' | translate }}</p>
                @if (activeSupport(); as access) {
                  <p>
                    <strong>{{ nameForBuilding(state, access.buildingId) }}</strong>
                  </p>
                  <span class="badge">{{ 'platform.readOnly' | translate }}</span>
                  <p>
                    {{ 'dashboard.sensorsActive' | translate }} · {{ access.activeSensors }} /
                    {{ access.totalSensors }}
                  </p>
                  <p>{{ 'dashboard.activeAlerts' | translate }} · {{ access.openAlerts }}</p>
                  <p>{{ 'common.reason' | translate }} · {{ access.reason }}</p>
                  <p>
                    {{ 'billing.expires' | translate }}
                    <rumi-lima-time [value]="access.expiresAt" />
                  </p>
                  <div class="row-actions">
                    <button
                      mat-stroked-button
                      type="button"
                      [disabled]="task.running()"
                      (click)="endSupport()"
                    >
                      {{ 'platform.action.closeSupport' | translate }}
                    </button>
                  </div>
                } @else {
                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>{{ 'common.building' | translate }}</mat-label>
                    <mat-select
                      [value]="supportTarget()"
                      (selectionChange)="supportTarget.set($event.value)"
                    >
                      @for (building of state.buildings; track building.id) {
                        <mat-option [value]="building.id">{{ building.name }}</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                  <div class="row-actions">
                    <button
                      mat-flat-button
                      type="button"
                      [disabled]="!supportTarget() || task.running()"
                      (click)="openSupport()"
                    >
                      {{ 'platform.action.openSupport' | translate }}
                    </button>
                  </div>
                }
              </article>
            }
          }
        }
      }
    </section>
  `,
})
export class PlatformPage {
  protected readonly api = inject(PlatformGateway);
  protected readonly section = inject(ActivatedRoute).snapshot.data['section'] as string;
  private readonly dialog = inject(MatDialog);
  protected readonly task = actionState();
  protected readonly supportTarget = signal('');
  protected readonly selectedAdmins = signal<Record<string, string>>({});
  protected readonly data = loadResource(signal(true), () =>
    forkJoin({
      snapshot: this.api.snapshot(),
      support: this.section === 'support' ? this.api.support() : of(null),
    }),
  );
  private readonly tick = toSignal(timer(0, 1000).pipe(map(() => Date.now())), {
    initialValue: Date.now(),
  });
  protected readonly ready = computed(() => {
    const state = this.data.state();
    return state.status === 'ready' ? state.data.snapshot : null;
  });
  protected readonly activeSupport = computed(() => {
    const state = this.data.state();
    const access = state.status === 'ready' ? state.data.support : null;
    return access && Date.parse(access.expiresAt) > this.tick() ? access : null;
  });

  protected chooseAdmin(buildingId: string, userId: string): void {
    this.selectedAdmins.update((value) => ({ ...value, [buildingId]: userId }));
  }

  protected change(action: PlatformAction, id: string, admin?: string): void {
    confirmDecision(this.dialog, {
      title: 'platform.action.' + action,
      description: 'platform.auditNotice',
      needsReason: true,
    }).subscribe((reason) =>
      this.task.run(
        () => this.api.change(action, id, reason, admin),
        () => {
          this.selectedAdmins.set({});
          this.data.reload();
        },
      ),
    );
  }

  protected openSupport(): void {
    const id = this.supportTarget();
    if (!id) return;
    confirmDecision(this.dialog, {
      title: 'platform.action.openSupport',
      description: 'platform.supportPolicy',
      needsReason: true,
    }).subscribe((reason) =>
      this.task.run(
        () => this.api.openSupport(id, reason),
        () => this.data.reload(),
      ),
    );
  }

  protected endSupport(): void {
    this.task.run(
      () => this.api.closeSupport(),
      () => this.data.reload(),
    );
  }

  protected nameForAdmin(state: PlatformSnapshot, id: string): string {
    return state.users.find((user) => user.id === id)?.name ?? id;
  }
  protected nameForBuilding(state: PlatformSnapshot, id: string): string {
    return state.buildings.find((building) => building.id === id)?.name ?? id;
  }
}
