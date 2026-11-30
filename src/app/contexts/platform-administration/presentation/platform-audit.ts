import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { of } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';
import { loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { PlatformGateway } from '../application/platform-gateway';
import {
  iamAuditActions,
  isPlatformId,
  timelineEvents,
  validAuditFilters,
} from '../domain/platform-iam';
import { auditActions } from '../domain/platform-permissions';
import { PlatformOperations } from './platform-operations';
import { searchText } from './platform-directory';

const auditIcons = {
  access: 'M15.5 14a4.5 4.5 0 1 0-4.2-6.1H9L4 13v4h4v-2h2v-2h2.7a4.5 4.5 0 0 0 2.8 1Z M17 9.5h.01',
  building: 'M4 21h16M6 21V3h12v18M10 7h.01M14 7h.01M10 11h.01M14 11h.01M10 21v-5h4v5',
  money: 'M3 6h18v12H3zM3 10h18M7 14h4',
  alert: 'M12 3 2.5 20h19L12 3Zm0 6v4m0 3h.01',
  platform: 'M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Zm-3-10 2 2 4-4',
};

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
        @if (operations.iam) {
          @if (mode() === 'general') {
            <label class="platform-field">
              <span>{{ 'platform.liveAudit.actor' | translate }}</span>
              <input
                #liveActor
                [value]="actorId()"
                (change)="setId('actor', liveActor.value)"
                [attr.aria-invalid]="actorId() && !validId(actorId()) ? true : null"
                autocomplete="off"
                spellcheck="false"
              />
            </label>
          }
          <label class="platform-field">
            <span>{{ 'platform.liveAudit.subject' | translate }}</span>
            <input
              #liveUser
              [value]="subjectUserId()"
              (change)="setId('subject', liveUser.value)"
              [attr.aria-invalid]="subjectUserId() && !validId(subjectUserId()) ? true : null"
              autocomplete="off"
              spellcheck="false"
            />
          </label>
        } @else {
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
        }
        <label class="platform-field">
          <span>{{ 'platform.activityType' | translate }}</span>
          <select
            #typeFilter
            [value]="action()"
            (change)="action.set(typeFilter.value); page.set(0)"
          >
            <option value="">{{ 'common.all' | translate }}</option>
            @for (item of actions(); track item) {
              <option [value]="item">{{ actionKey(item) | translate }}</option>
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
        @if (operations.iam) {
          <label class="platform-field">
            <span>{{ 'platform.liveAudit.size' | translate }}</span>
            <select #pageSize [value]="size()" (change)="setSize(pageSize.value)">
              @for (option of sizes; track option) {
                <option [value]="option">{{ option }}</option>
              }
            </select>
          </label>
        }
      </div>
      @if (invalidIds()) {
        <p class="inline-feedback" role="alert">{{ 'platform.invalidUuid' | translate }}</p>
      } @else if (mode() === 'user' && !subjectUserId()) {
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
                      <strong class="audit-event-title">
                        <svg
                          viewBox="0 0 24 24"
                          width="20"
                          height="20"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.6"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <path [attr.d]="icon(entry.action)" />
                        </svg>
                        {{ actionKey(entry.action) | translate }}
                      </strong>
                      <rumi-lima-time [value]="entry.occurredAt" />
                    </header>
                    @if (entry.target || entry.targetId) {
                      <p>
                        {{
                          nameFor(entry.subjectUserId) || entry.target || shortId(entry.targetId)
                        }}
                      </p>
                    }
                    <p>
                      {{
                        nameFor(entry.actorId) ||
                          entry.actor ||
                          shortId(entry.actorId) ||
                          ('platform.auditSystem' | translate)
                      }}
                      @if (entry.actorRole) {
                        <span class="platform-tag">{{
                          'platform.role.' + entry.actorRole | translate
                        }}</span>
                      } @else if (entry.actorId) {
                        <span class="platform-tag">{{
                          entry.source || ('platform.auditSystem' | translate)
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
  protected readonly operations = inject(PlatformOperations);
  private readonly api = inject(PlatformGateway);
  protected readonly search = signal('');
  protected readonly mode = signal<'general' | 'user'>('general');
  protected readonly actorId = signal('');
  protected readonly subjectUserId = signal('');
  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly action = signal('');
  protected readonly page = signal(0);
  protected readonly size = signal(20);
  protected readonly sizes = [20, 50, 100];
  protected readonly validId = isPlatformId;
  protected readonly invalidIds = computed(
    () =>
      !!this.operations.iam &&
      [this.subjectUserId(), this.mode() === 'general' ? this.actorId() : ''].some(
        (id) => id && !isPlatformId(id),
      ),
  );
  protected readonly actions = computed(() => {
    if (!this.operations.iam) return [...auditActions, 'supportExpired'];
    return this.mode() === 'user'
      ? [...Object.keys(timelineEvents), ...iamAuditActions]
      : iamAuditActions;
  });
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
    if ((timeline && !subjectUserId) || this.invalidIds() || (from && to && from > to)) return null;
    const filters = {
      timelineUserId: timeline ? subjectUserId : undefined,
      subjectUserId: timeline ? undefined : subjectUserId,
      actorId: timeline ? undefined : this.actorId() || undefined,
      types: this.action() || undefined,
      from: from ? new Date(from + 'T00:00:00-05:00').toISOString() : undefined,
      to: to ? new Date(Date.parse(to + 'T00:00:00-05:00') + 86_400_000).toISOString() : undefined,
      page: this.page(),
      size: this.operations.iam ? this.size() : undefined,
    };
    return validAuditFilters(filters) ? filters : null;
  });
  protected readonly data = loadResource(this.filters, (filters) =>
    filters ? (this.operations.iam ?? this.api).audit(filters) : of(null),
  );

  protected setScope(scope: string): void {
    this.mode.set(scope === 'user' ? 'user' : 'general');
    this.action.set('');
    this.page.set(0);
  }

  protected nameFor(id: string | null | undefined): string | undefined {
    return id ? this.identities().get(id)?.name : undefined;
  }

  protected setId(field: 'actor' | 'subject', value: string): void {
    (field === 'actor' ? this.actorId : this.subjectUserId).set(value.trim().toLowerCase());
    this.page.set(0);
  }

  protected setSize(value: string): void {
    const size = Number(value);
    if (!this.sizes.includes(size)) return;
    this.size.set(size);
    this.page.set(0);
  }

  protected shortId(id: string | null): string {
    return !id ? '' : isPlatformId(id) ? id.slice(0, 8) + '…' + id.slice(-4) : id;
  }

  protected actionKey(action: string): string {
    if (Object.hasOwn(timelineEvents, action)) return 'platform.auditEvent.' + action;
    return [...auditActions, 'supportExpired'].includes(action)
      ? 'platform.action.' + action
      : 'platform.auditEvent.unknown';
  }

  protected icon(action: string): string {
    const category = timelineEvents[action as keyof typeof timelineEvents] ?? 'platform';
    return auditIcons[category];
  }
}
