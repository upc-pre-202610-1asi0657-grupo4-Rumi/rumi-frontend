import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { auditActions } from '../domain/platform-permissions';
import { PlatformOperations } from './platform-operations';
import { searchText } from './platform-directory';

@Component({
  selector: 'rumi-platform-audit',
  imports: [LimaTime, TranslatePipe],
  template: `
    <section class="surface-card" aria-labelledby="timeline-title">
      <header class="platform-section-header">
        <h2 id="timeline-title">{{ 'platform.timeline' | translate }}</h2>
      </header>
      <div class="platform-filters audit-filters">
        <label class="platform-field">
          <span>{{ 'platform.searchUsers' | translate }}</span>
          <input
            type="search"
            #query
            [value]="search()"
            (input)="search.set(query.value); user.set('')"
          />
        </label>
        <label class="platform-field">
          <span>{{ 'platform.auditUser' | translate }}</span>
          <select #userFilter [value]="user()" (change)="user.set(userFilter.value)">
            <option value="">{{ 'platform.allActivity' | translate }}</option>
            @for (item of users(); track item.id) {
              <option [value]="item.id">{{ item.name }} · {{ item.email }}</option>
            }
          </select>
        </label>
        <label class="platform-field">
          <span>{{ 'platform.activityType' | translate }}</span>
          <select #typeFilter [value]="action()" (change)="action.set(typeFilter.value)">
            <option value="">{{ 'common.all' | translate }}</option>
            @for (item of actions; track item) {
              <option [value]="item">{{ 'platform.action.' + item | translate }}</option>
            }
          </select>
        </label>
        <label class="platform-field"
          ><span>{{ 'platform.from' | translate }}</span
          ><input #start type="date" (input)="from.set(start.value)"
        /></label>
        <label class="platform-field"
          ><span>{{ 'platform.to' | translate }}</span
          ><input #end type="date" [min]="from()" (input)="to.set(end.value)"
        /></label>
      </div>
      <p class="muted" role="status">
        {{ 'platform.eventCount' | translate: { total: entries().length } }}
      </p>
      @if (entries().length) {
        <ol class="platform-timeline">
          @for (entry of entries(); track entry.id) {
            <li>
              <header>
                <strong>{{ 'platform.action.' + entry.action | translate }}</strong><rumi-lima-time
                  [value]="entry.occurredAt"
                />
              </header>
              @if (entry.target) {
                <p>{{ entry.target }}</p>
              }
              <p>
                {{ entry.actor || ('platform.status.ANONYMIZED' | translate) }}
                <span class="platform-tag">{{
                  'platform.role.' + entry.actorRole | translate
                }}</span>
              </p>
              <p class="timeline-reason">
                <strong>{{ 'common.reason' | translate }}</strong> {{ entry.reason }}
              </p>
            </li>
          }
        </ol>
      } @else {
        <p class="platform-empty">{{ 'platform.noAudit' | translate }}</p>
      }
    </section>
  `,
})
export class PlatformAudit {
  private readonly operations = inject(PlatformOperations);
  protected readonly search = signal('');
  protected readonly user = signal('');
  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly action = signal('');
  protected readonly actions = auditActions;
  protected readonly users = computed(() => {
    const query = searchText(this.search());
    return (this.operations.snapshot()?.users ?? []).filter(
      (item) => item.email && searchText(item.name + ' ' + item.email).includes(query),
    );
  });
  protected readonly entries = computed(() => {
    const user = this.user();
    const action = this.action();
    const from = this.from() ? Date.parse(this.from() + 'T00:00:00-05:00') : -Infinity;
    const to = this.to() ? Date.parse(this.to() + 'T23:59:59.999-05:00') : Infinity;
    return (this.operations.snapshot()?.audit ?? [])
      .filter(
        (entry) =>
          (!user || user === entry.actorId || user === entry.targetId) &&
          (!action || action === entry.action) &&
          Date.parse(entry.occurredAt) >= from &&
          Date.parse(entry.occurredAt) <= to,
      )
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  });
}
