import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { of } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { PlatformGateway } from '../application/platform-gateway';
import { auditActions } from '../domain/platform-permissions';
import { PlatformOperations } from './platform-operations';
import { searchText } from './platform-directory';

@Component({
  selector: 'rumi-platform-audit',
  imports: [DataState, LimaTime, MatButtonModule, TranslatePipe],
  template: `
    <section class="surface-card" aria-labelledby="timeline-title">
      <header class="platform-section-header">
        <h2 id="timeline-title">{{ 'platform.timeline' | translate }}</h2>
      </header>
      <label class="platform-field">
        <span>{{ 'platform.auditScope' | translate }}</span>
        <select #scope [value]="mode()" (change)="setScope(scope.value)">
          <option value="general">{{ 'platform.allActivity' | translate }}</option>
          <option value="user">{{ 'platform.userTimeline' | translate }}</option>
        </select>
      </label>
      <div class="platform-filters audit-filters">
        <label class="platform-field">
          <span>{{ 'platform.searchUsers' | translate }}</span>
          <input type="search" #query [value]="search()" (input)="search.set(query.value)" />
        </label>
        @if (mode() === 'general') {
          <label class="platform-field">
            <span>{{ 'platform.auditActor' | translate }}</span>
            <select #actor [value]="actorId()" (change)="actorId.set(actor.value); page.set(0)">
              <option value="">{{ 'common.all' | translate }}</option>
              @for (item of actors(); track item.id) {
                <option [value]="item.id">{{ item.name }} · {{ item.email }}</option>
              }
            </select>
          </label>
        }
        <label class="platform-field">
          <span>{{ 'platform.auditUser' | translate }}</span>
          <select
            #userFilter
            [value]="subjectUserId()"
            (change)="subjectUserId.set(userFilter.value); page.set(0)"
          >
            <option value="">
              {{ (mode() === 'general' ? 'common.all' : 'platform.chooseAuditUser') | translate }}
            </option>
            @for (item of users(); track item.id) {
              <option [value]="item.id">{{ item.name }} · {{ item.email }}</option>
            }
          </select>
        </label>
        <label class="platform-field">
          <span>{{ 'platform.activityType' | translate }}</span>
          <select
            #typeFilter
            [value]="action()"
            (change)="action.set(typeFilter.value); page.set(0)"
          >
            <option value="">{{ 'common.all' | translate }}</option>
            @for (item of actions; track item) {
              <option [value]="item">{{ 'platform.action.' + item | translate }}</option>
            }
          </select>
        </label>
        <label class="platform-field"
          ><span>{{ 'platform.from' | translate }}</span
          ><input #start type="date" (input)="from.set(start.value); page.set(0)"
        /></label>
        <label class="platform-field"
          ><span>{{ 'platform.to' | translate }}</span
          ><input #end type="date" [min]="from()" (input)="to.set(end.value); page.set(0)"
        /></label>
      </div>
      @if (mode() === 'user' && !subjectUserId()) {
        <p class="platform-empty">{{ 'platform.chooseAuditUser' | translate }}</p>
      } @else if (from() && to() && from() > to()) {
        <p class="inline-feedback" role="alert">{{ 'platform.auditDateRange' | translate }}</p>
      } @else {
        <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
        @if (data.state(); as state) {
          @if (state.status === 'ready' && state.data; as result) {
            <p class="muted" role="status">
              {{ 'platform.eventCount' | translate: { total: result.total } }}
            </p>
            @if (result.items.length) {
              <ol class="platform-timeline">
                @for (entry of result.items; track entry.id) {
                  <li>
                    <header>
                      <strong>{{ actionLabel(entry.action) }}</strong><rumi-lima-time
                        [value]="entry.occurredAt"
                      />
                    </header>
                    @if (entry.target) {
                      <p>{{ nameFor(entry.subjectUserId) || entry.target }}</p>
                    }
                    <p>
                      {{
                        nameFor(entry.actorId) ||
                          entry.actor ||
                          ('platform.auditSystem' | translate)
                      }}
                      @if (entry.actorRole) {
                        <span class="platform-tag">{{
                          'platform.role.' + entry.actorRole | translate
                        }}</span>
                      }
                    </p>
                    @if (entry.reason) {
                      <p class="timeline-reason">
                        <strong>{{ 'common.reason' | translate }}</strong> {{ entry.reason }}
                      </p>
                    }
                  </li>
                }
              </ol>
            } @else {
              <p class="platform-empty">{{ 'platform.noAudit' | translate }}</p>
            }
            <div class="row-actions">
              <button
                mat-stroked-button
                type="button"
                [disabled]="!page()"
                (click)="page.update(previous)"
              >
                {{ 'platform.previous' | translate }}
              </button>
              <button
                mat-stroked-button
                type="button"
                [disabled]="!result.hasNext"
                (click)="page.update(next)"
              >
                {{ 'platform.next' | translate }}
              </button>
            </div>
          }
        }
      }
    </section>
  `,
})
export class PlatformAudit {
  private readonly operations = inject(PlatformOperations);
  private readonly api = inject(PlatformGateway);
  private readonly translate = inject(TranslateService);
  protected readonly search = signal('');
  protected readonly mode = signal<'general' | 'user'>('general');
  protected readonly actorId = signal('');
  protected readonly subjectUserId = signal('');
  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly action = signal('');
  protected readonly page = signal(0);
  protected readonly actions = [...auditActions, 'supportExpired'];
  protected readonly previous = (page: number) => page - 1;
  protected readonly next = (page: number) => page + 1;
  private readonly identities = computed(
    () => new Map((this.operations.snapshot()?.users ?? []).map((user) => [user.id, user])),
  );
  protected readonly users = computed(() => {
    const query = searchText(this.search());
    return [...this.identities().values()].filter(
      (user) =>
        user.email &&
        (user.id === this.actorId() ||
          user.id === this.subjectUserId() ||
          searchText(user.name + ' ' + user.email).includes(query)),
    );
  });
  protected readonly actors = computed(() =>
    this.users().filter(
      (user) => user.role === 'PLATFORM_ADMIN' || user.role === 'PLATFORM_SUPPORT',
    ),
  );
  private readonly filters = computed(() => {
    this.operations.revision();
    const from = this.from();
    const to = this.to();
    const subjectUserId = this.subjectUserId() || undefined;
    const timeline = this.mode() === 'user';
    if ((timeline && !subjectUserId) || (from && to && from > to)) return null;
    return {
      timelineUserId: timeline ? subjectUserId : undefined,
      subjectUserId: timeline ? undefined : subjectUserId,
      actorId: timeline ? undefined : this.actorId() || undefined,
      types: this.action() || undefined,
      from: from ? new Date(from + 'T00:00:00-05:00').toISOString() : undefined,
      to: to ? new Date(to + 'T23:59:59.999-05:00').toISOString() : undefined,
      page: this.page(),
    };
  });
  protected readonly data = loadResource(this.filters, (filters) =>
    filters ? this.api.audit(filters) : of(null),
  );

  protected setScope(scope: string): void {
    this.mode.set(scope === 'user' ? 'user' : 'general');
    this.page.set(0);
  }

  protected nameFor(id: string | null | undefined): string | undefined {
    return id ? this.identities().get(id)?.name : undefined;
  }

  protected actionLabel(action: string): string {
    const key = 'platform.action.' + action;
    const label = this.translate.instant(key);
    return label === key ? action : label;
  }
}
