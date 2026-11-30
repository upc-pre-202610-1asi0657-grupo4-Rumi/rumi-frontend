import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { TranslatePipe } from '@ngx-translate/core';
import { Languages } from '../../../core/i18n/language';
import { Role, roles } from '../../iam/domain/auth';
import { PlatformBuilding, PlatformUser } from '../domain/platform';
import { PlatformControl } from './platform-control';
import { PlatformOperations } from './platform-operations';

interface DetailsData {
  kind: 'user' | 'building';
  id: string;
  operations: PlatformOperations;
}

@Component({
  selector: 'rumi-platform-details',
  imports: [DatePipe, MatButtonModule, MatDialogModule, PlatformControl, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ title() || ('platform.detailsActions' | translate) }}</h2>
    <mat-dialog-content class="platform-detail-body">
      @if (user(); as account) {
        <p>
          <span class="platform-tag" [attr.data-status]="account.status">{{
            'platform.status.' + account.status | translate
          }}</span>
        </p>
        <dl class="platform-definition">
          <dt>{{ 'auth.email' | translate }}</dt>
          <dd>{{ account.email || '—' }}</dd>
          <dt>{{ 'platform.phone' | translate }}</dt>
          <dd>{{ account.phone || '—' }}</dd>
          <dt>{{ 'platform.userType' | translate }}</dt>
          <dd>{{ 'platform.role.' + account.role | translate }}</dd>
          <dt>{{ 'platform.buildings' | translate }}</dt>
          <dd>{{ assignedBuildings() || '—' }}</dd>
          <dt>{{ 'platform.subscription' | translate }}</dt>
          <dd>
            {{
              (activeSubscription() ? 'platform.subscribed' : 'platform.unsubscribed') | translate
            }}
          </dd>
          <dt>{{ 'platform.joined' | translate }}</dt>
          <dd>{{ account.createdAt | date: 'dd/MM/yyyy' : '-0500' : language.locale() }}</dd>
          <dt>{{ 'platform.lastAccess' | translate }}</dt>
          <dd>
            {{
              (account.lastAccessAt | date: 'dd/MM/yyyy HH:mm' : '-0500' : language.locale()) || '—'
            }}
          </dd>
          @if (account.sessionsRevokedAt) {
            <dt>{{ 'platform.sessionsRevoked' | translate }}</dt>
            <dd>
              {{
                account.sessionsRevokedAt | date: 'dd/MM/yyyy HH:mm' : '-0500' : language.locale()
              }}
            </dd>
          }
        </dl>
        @if (account.status !== 'ANONYMIZED') {
          <h3>{{ 'platform.actions' | translate }}</h3>
          <div class="row-actions">
            <rumi-platform-control action="editUser" (invoke)="edit(account)" />
            <rumi-platform-control
              action="changeRole"
              [inactive]="account.id === data.operations.actorId()"
              (invoke)="changeRole(account)"
            />
            <rumi-platform-control action="sendReset" (invoke)="userAction('sendReset', account)" />
            <rumi-platform-control
              action="sendInvite"
              (invoke)="userAction('sendInvite', account)"
            />
            @if (account.status === 'SUSPENDED') {
              <rumi-platform-control
                action="reactivateUser"
                (invoke)="userAction('reactivateUser', account)"
              />
            } @else {
              <rumi-platform-control
                action="suspendUser"
                [inactive]="account.id === data.operations.actorId()"
                (invoke)="userAction('suspendUser', account)"
              />
            }
            <rumi-platform-control
              action="revokeSessions"
              [inactive]="account.id === data.operations.actorId()"
              (invoke)="userAction('revokeSessions', account)"
            />
            <rumi-platform-control
              action="anonymize"
              [inactive]="account.id === data.operations.actorId()"
              (invoke)="userAction('anonymize', account)"
            />
          </div>
        }
      }
      @if (building(); as property) {
        <p>
          <span class="platform-tag" [attr.data-status]="property.status">{{
            'platform.status.' + property.status | translate
          }}</span>
        </p>
        <dl class="platform-definition">
          <dt>{{ 'platform.address' | translate }}</dt>
          <dd>{{ property.address }}</dd>
          <dt>{{ 'platform.administrator' | translate }}</dt>
          <dd>{{ administrator() }}</dd>
          <dt>{{ 'platform.residents' | translate }}</dt>
          <dd>{{ residentCount() }}</dd>
          <dt>{{ 'platform.sensors' | translate }}</dt>
          <dd>{{ property.sensorCount }}</dd>
          <dt>{{ 'platform.subscription' | translate }}</dt>
          <dd>{{ plan() ? ('billing.plan.' + plan() | translate) : '—' }}</dd>
        </dl>
        <h3>{{ 'platform.actions' | translate }}</h3>
        <div class="row-actions">
          @if (property.status === 'ACTIVE') {
            <rumi-platform-control
              action="suspendBuilding"
              (invoke)="buildingAction('suspendBuilding', property)"
            />
          } @else {
            <rumi-platform-control
              action="reactivateBuilding"
              (invoke)="buildingAction('reactivateBuilding', property)"
            />
          }
          <rumi-platform-control
            action="changeAdministrator"
            (invoke)="changeAdministrator(property)"
          />
        </div>
      }
      @if (data.operations.failure()) {
        <p class="inline-feedback" role="alert">{{ data.operations.failure() | translate }}</p>
      }
      @if (data.operations.notice()) {
        <p class="status-note" role="status">{{ data.operations.notice() | translate }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button type="button" [mat-dialog-close]="undefined">
        {{ 'common.close' | translate }}
      </button>
    </mat-dialog-actions>
  `,
})
export class PlatformDetails {
  protected readonly data = inject<DetailsData>(MAT_DIALOG_DATA);
  protected readonly language = inject(Languages);
  private readonly snapshot = this.data.operations.snapshot;
  protected readonly user = computed(() =>
    this.data.kind === 'user'
      ? this.snapshot()?.users.find((item) => item.id === this.data.id)
      : undefined,
  );
  protected readonly building = computed(() =>
    this.data.kind === 'building'
      ? this.snapshot()?.buildings.find((item) => item.id === this.data.id)
      : undefined,
  );
  protected readonly title = computed(() => this.user()?.name ?? this.building()?.name ?? '');
  protected readonly assignedBuildings = computed(() =>
    this.snapshot()
      ?.buildings.filter((item) => this.user()?.buildingIds.includes(item.id))
      .map((item) => item.name)
      .join(', '),
  );
  protected readonly activeSubscription = computed(() =>
    this.snapshot()?.subscriptions.some(
      (item) => item.status === 'ACTIVE' && this.user()?.buildingIds.includes(item.buildingId),
    ),
  );
  protected readonly administrator = computed(
    () =>
      this.snapshot()?.users.find((item) => item.id === this.building()?.administratorId)?.name ||
      '—',
  );
  protected readonly residentCount = computed(
    () =>
      this.snapshot()?.users.filter(
        (item) => item.role === 'RESIDENT' && item.buildingIds.includes(this.data.id),
      ).length ?? 0,
  );
  protected readonly plan = computed(
    () => this.snapshot()?.subscriptions.find((item) => item.buildingId === this.data.id)?.plan,
  );

  protected edit(user: PlatformUser): void {
    this.data.operations.write(
      'editUser',
      (values) => ({
        type: 'editUser',
        targetId: user.id,
        name: values['name'],
        phone: values['phone'].trim(),
      }),
      {
        target: user.email,
        fields: [
          { name: 'name', label: 'platform.name', value: user.name },
          {
            name: 'phone',
            label: 'platform.phone',
            type: 'tel',
            value: user.phone,
            required: false,
            pattern: /^\+[1-9][0-9]{7,14}$/,
          },
        ],
      },
    );
  }

  protected changeRole(user: PlatformUser): void {
    this.data.operations.write(
      'changeRole',
      (values) => ({
        type: 'changeRole',
        targetId: user.id,
        role: values['role'] as Role,
        expiresAt: values['end'] ? new Date(values['end'] + 'T23:59:59-05:00').toISOString() : null,
      }),
      {
        target: user.email,
        fields: [
          {
            name: 'role',
            label: 'platform.userType',
            value: user.role,
            options: roles.map((role) => ({
              value: role,
              label: 'platform.role.' + role,
              translate: true,
            })),
          },
          {
            name: 'end',
            label: 'platform.supportExpiry',
            type: 'date',
            required: false,
            value: user.supportExpiresAt
              ? new Date(Date.parse(user.supportExpiresAt) - 18_000_000).toISOString().slice(0, 10)
              : '',
          },
        ],
      },
    );
  }

  protected userAction(
    type:
      | 'suspendUser'
      | 'reactivateUser'
      | 'revokeSessions'
      | 'anonymize'
      | 'sendReset'
      | 'sendInvite',
    user: PlatformUser,
  ): void {
    const confirmation =
      type === 'suspendUser' || type === 'revokeSessions' || type === 'anonymize'
        ? user.email
        : undefined;
    this.data.operations.write(type, () => ({ type, targetId: user.id }), {
      target: user.email,
      confirmation,
    });
  }

  protected buildingAction(
    type: 'suspendBuilding' | 'reactivateBuilding',
    building: PlatformBuilding,
  ): void {
    this.data.operations.write(type, () => ({ type, targetId: building.id }), {
      target: type === 'suspendBuilding' ? undefined : building.name,
      confirmation: type === 'suspendBuilding' ? building.name : undefined,
    });
  }

  protected changeAdministrator(building: PlatformBuilding): void {
    this.data.operations.write(
      'changeAdministrator',
      (values) => ({
        type: 'changeAdministrator',
        targetId: building.id,
        administratorId: values['administrator'],
      }),
      {
        target: building.name,
        fields: [
          {
            name: 'administrator',
            label: 'platform.administrator',
            value: building.administratorId,
            options: (this.snapshot()?.users ?? [])
              .filter((user) => user.role === 'ADMINISTRATOR' && user.status === 'ACTIVE')
              .map((user) => ({ value: user.id, label: user.name })),
          },
        ],
      },
    );
  }
}
