import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, Injector, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { TranslatePipe } from '@ngx-translate/core';
import { map, timer } from 'rxjs';
import { Languages } from '../../../core/i18n/language';
import {
  maxSupportAccessMs,
  PlatformBuilding,
  PlatformSubscription,
  subscriptionStatuses,
  SubscriptionStatus,
} from '../domain/platform';
import { PlatformControl } from './platform-control';
import { fromLimaDateTime, limaDateTime } from './platform-dates';
import { PlatformDetails } from './platform-details';
import { PlatformOperations } from './platform-operations';

const day = 86_400_000;
export function dueSoon(subscription: PlatformSubscription, now: number): boolean {
  const expiry = Date.parse(subscription.expiresAt ?? '');
  return subscription.status === 'ACTIVE' && expiry > now && expiry <= now + 30 * day;
}

function limaDay(value: string | null): string {
  return value ? new Date(Date.parse(value) - 5 * 3_600_000).toISOString().slice(0, 10) : '';
}

function dateAtLima(value: string, end = false): string | null {
  return value
    ? new Date(value + (end ? 'T23:59:59-05:00' : 'T00:00:00-05:00')).toISOString()
    : null;
}

@Component({
  selector: 'rumi-platform-records',
  imports: [CurrencyPipe, DatePipe, PlatformControl, TranslatePipe],
  templateUrl: './platform-records.html',
})
export class PlatformRecords {
  readonly section = input.required<'subscriptions' | 'buildings' | 'support'>();
  protected readonly operations = inject(PlatformOperations);
  protected readonly locale = inject(Languages).locale;
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  protected readonly display = signal('all');
  protected readonly now = toSignal(timer(0, 60_000).pipe(map(() => Date.now())), {
    initialValue: Date.now(),
  });
  private readonly snapshot = this.operations.snapshot;
  private readonly subscriptions = computed(() => this.snapshot()?.subscriptions ?? []);
  protected readonly buildings = computed(() => {
    const state = this.snapshot();
    return (state?.buildings ?? []).map((building) => ({
      ...building,
      administrator:
        building.administratorName ||
        state?.users.find((user) => user.id === building.administratorId)?.name ||
        '—',
      residents:
        building.residentCount ??
        state?.users.filter(
          (user) => user.role === 'RESIDENT' && user.buildingIds.includes(building.id),
        ).length ??
        0,
      plan:
        building.subscription?.plan ??
        state?.subscriptions.find((subscription) => subscription.buildingId === building.id)?.plan,
    }));
  });
  protected readonly totals = computed(() => {
    const summary = this.snapshot()?.summary?.subscriptions;
    return {
      active:
        summary?.active ?? this.subscriptions().filter((item) => item.status === 'ACTIVE').length,
      due:
        summary?.expiring ??
        this.subscriptions().filter((item) => dueSoon(item, this.now())).length,
      pending:
        summary?.pending ??
        this.subscriptions().filter((item) => item.status === 'PENDING_PAYMENT').length,
    };
  });
  protected readonly visibleSubscriptions = computed(() =>
    this.subscriptions().filter((item) => {
      const filter = this.display();
      if (filter === 'all') return true;
      return filter === 'due' ? dueSoon(item, this.now()) : item.status === filter;
    }),
  );
  protected readonly support = computed(
    () =>
      this.snapshot()?.users.filter(
        (user) => user.role === 'PLATFORM_SUPPORT' && user.status !== 'ANONYMIZED',
      ) ?? [],
  );

  protected buildingName(id: string): string {
    return this.buildings().find((building) => building.id === id)?.name ?? '—';
  }

  protected remaining(expiresAt: string | null): number | null {
    return expiresAt
      ? Math.max(0, Math.ceil((Date.parse(expiresAt) - this.now()) / (60 * 60_000)))
      : null;
  }

  protected openBuilding(building: PlatformBuilding): void {
    this.dialog.open(PlatformDetails, {
      data: { kind: 'building', id: building.id, operations: this.operations },
      injector: this.injector,
      width: '34rem',
      maxWidth: '100vw',
      height: '100dvh',
      maxHeight: '100dvh',
      position: { right: '0', top: '0' },
      panelClass: 'platform-detail-panel',
    });
  }

  protected edit(subscription: PlatformSubscription): void {
    this.operations.write(
      'editSubscription',
      (values) => ({
        type: 'editSubscription',
        targetId: subscription.id,
        status: values['status'] as SubscriptionStatus,
        startsAt:
          values['start'] === limaDay(subscription.startsAt)
            ? subscription.startsAt
            : dateAtLima(values['start']),
        expiresAt:
          values['end'] === limaDay(subscription.expiresAt)
            ? subscription.expiresAt
            : dateAtLima(values['end'], true),
      }),
      {
        target: this.buildingName(subscription.buildingId),
        fields: [
          {
            name: 'status',
            label: 'platform.state',
            value: subscription.status,
            options: subscriptionStatuses.map((value) => ({
              value,
              label: 'billing.status.' + value,
              translate: true,
            })),
          },
          {
            name: 'start',
            label: 'platform.start',
            type: 'date',
            value: limaDay(subscription.startsAt),
            required: false,
          },
          {
            name: 'end',
            label: 'platform.end',
            type: 'date',
            value: limaDay(subscription.expiresAt),
            required: false,
          },
        ],
      },
    );
  }

  protected createSupport(): void {
    this.operations.write(
      'createSupport',
      (values) => ({
        type: 'createSupport',
        fullName: values['name'],
        email: values['email'],
        accessExpiresAt: fromLimaDateTime(values['end']),
      }),
      {
        fields: [
          { name: 'name', label: 'platform.name' },
          { name: 'email', label: 'auth.email', type: 'email' },
          {
            name: 'end',
            label: 'platform.supportExpiry',
            type: 'datetime-local',
            min: limaDateTime(Date.now() + 60_000),
            max: limaDateTime(Date.now() + maxSupportAccessMs),
          },
        ],
      },
    );
  }
}
