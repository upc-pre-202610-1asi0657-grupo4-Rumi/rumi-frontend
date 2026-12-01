import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { map, Observable } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';
import { loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { PlatformGateway } from '../application/platform-gateway';
import { Languages } from '../../../core/i18n/language';
import { isPlatformRole, RegistrationRole } from '../../iam/domain/auth';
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
  imports: [DataState, DatePipe, MatButtonModule, MatDialogModule, PlatformControl, TranslatePipe],
  template: `
    <h2 mat-dialog-title>{{ title() || ('platform.detailsActions' | translate) }}</h2>
    <mat-dialog-content class="platform-detail-body">
      <rumi-data-state [state]="details.state()" (retry)="details.reload()" />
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
          @if (account.supportExpiresAt) {
            <dt>{{ 'platform.end' | translate }}</dt>
            <dd>
              {{
                account.supportExpiresAt | date: 'dd/MM/yyyy HH:mm' : '-0500' : language.locale()
              }}
            </dd>
          }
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
            <rumi-platform-control
              action="editUser"
              [inactive]="!!data.operations.iam && isPlatformRole(account.role)"
              (invoke)="edit(account)"
            />
            <rumi-platform-control
              action="removePhone"
              [inactive]="!account.phone"
              (invoke)="userAction('removePhone', account)"
            />
            <rumi-platform-control
              action="changeRole"
              [inactive]="
                isPlatformRole(account.role) ||
                account.id === data.operations.actorId() ||
                (!!data.operations.iam && !!account.buildingIds.length)
              "
              (invoke)="changeRole(account)"
            />
            <rumi-platform-control
              action="sendReset"
              [inactive]="!!data.operations.iam && account.status !== 'ACTIVE'"
              (invoke)="userAction('sendReset', account)"
            />
            <rumi-platform-control
              action="sendInvite"
              [inactive]="!!data.operations.iam && account.status !== 'INVITED'"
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
              [inactive]="
                account.id === data.operations.actorId() ||
                (!!data.operations.iam && isPlatformRole(account.role))
              "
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
          <dd>
            @if (property.subscription; as subscription) {
              {{ 'billing.plan.' + subscription.plan | translate }} ·
              {{ 'billing.status.' + subscription.status | translate }}
              @if (subscription.expiresAt) {
                <time [attr.datetime]="subscription.expiresAt">
                  ·
                  {{
                    subscription.expiresAt | date: 'dd/MM/yyyy' : '-0500' : language.locale()
                  }}</time
                >
              }
            } @else {
              —
            }
          </dd>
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
  private readonly api = inject(PlatformGateway);
  protected readonly isPlatformRole = isPlatformRole;
  protected readonly details = loadResource(
    this.data.operations.revision,
    (): Observable<{ user: PlatformUser | null; building: PlatformBuilding | null }> =>
      this.data.kind === 'building'
        ? this.api.building(this.data.id).pipe(map((building) => ({ building, user: null })))
        : (this.data.operations.iam ?? this.api)
            .user(this.data.id)
            .pipe(map((user) => ({ user, building: null }))),
  );
  private readonly record = computed(() => {
    const state = this.details.state();
    return state.status === 'ready' ? state.data : null;
  });
  protected readonly user = computed(() => this.record()?.user);
  protected readonly building = computed(() => this.record()?.building);
  protected readonly title = computed(() => this.user()?.name ?? this.building()?.name ?? '');
  protected readonly assignedBuildings = computed(() => {
    const ids = this.user()?.buildingIds ?? [];
    if (this.data.operations.iam) return ids.map((id) => id.slice(0, 8) + '…').join(', ');
    return this.snapshot()
      ?.buildings.filter((item) => ids.includes(item.id))
      .map((item) => item.name)
      .join(', ');
  });
  protected readonly activeSubscription = computed(
    () =>
      this.user()?.activeSubscription ??
      this.snapshot()?.subscriptions.some(
        (item) => item.status === 'ACTIVE' && this.user()?.buildingIds.includes(item.buildingId),
      ) ??
      false,
  );
  protected readonly administrator = computed(
    () =>
      this.building()?.administratorName ||
      this.snapshot()?.users.find((item) => item.id === this.building()?.administratorId)?.name ||
      '—',
  );
  protected readonly residentCount = computed(() => this.building()?.residentCount ?? '—');

  protected edit(user: PlatformUser): void {
    this.data.operations.write(
      'editUser',
      (values) => ({
        type: 'editUser',
        targetId: user.id,
        fullName: values['name'],
      }),
      {
        target: user.email,
        fields: [{ name: 'name', label: 'platform.name', value: user.name }],
      },
    );
  }

  protected changeRole(user: PlatformUser): void {
    this.data.operations.write(
      'changeRole',
      (values) => ({
        type: 'changeRole',
        targetId: user.id,
        role: values['role'] as RegistrationRole,
      }),
      {
        target: user.email,
        confirmation: this.data.operations.iam ? user.email : undefined,
        fields: [
          {
            name: 'role',
            label: 'platform.userType',
            value: user.role,
            options: ['ADMINISTRATOR', 'RESIDENT'].map((role) => ({
              value: role,
              label: 'platform.role.' + role,
              translate: true,
            })),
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
      | 'sendInvite'
      | 'removePhone',
    user: PlatformUser,
  ): void {
    const confirmation =
      type === 'suspendUser' || type === 'revokeSessions' || type === 'anonymize'
        ? user.email
        : undefined;
    this.data.operations.write(type, () => ({ type, targetId: user.id }), {
      target: user.email,
      confirmation,
      guidance: type === 'removePhone' ? 'platform.removePhonePolicy' : undefined,
    });
  }

  protected buildingAction(
    type: 'suspendBuilding' | 'reactivateBuilding',
    building: PlatformBuilding,
  ): void {
    this.data.operations.write(type, () => ({ type, targetId: building.id }), {
      target: type === 'suspendBuilding' ? undefined : building.name,
      confirmation: type === 'suspendBuilding' ? building.name : undefined,
      guidance: type === 'suspendBuilding' ? 'platform.suspensionPolicy' : undefined,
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
        confirmation: building.name,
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
