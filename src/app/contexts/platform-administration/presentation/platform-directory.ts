import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, Injector, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { of } from 'rxjs';
import { loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { TranslatePipe } from '@ngx-translate/core';
import { Languages } from '../../../core/i18n/language';
import { RegistrationRole, roles } from '../../iam/domain/auth';
import { PlatformUser, UserSort } from '../domain/platform';
import { PlatformControl } from './platform-control';
import { PlatformDetails } from './platform-details';
import { PlatformOperations } from './platform-operations';

const pageSize = 8;
const sortOptions = [
  { column: 'createdAt', descending: true, key: 'newest' },
  { column: 'createdAt', descending: false, key: 'oldest' },
  { column: 'lastAccessAt', descending: true, key: 'recentAccess' },
  { column: 'lastAccessAt', descending: false, key: 'oldestAccess' },
  { column: 'subscription', descending: true, key: 'subscribedFirst' },
  { column: 'subscription', descending: false, key: 'unsubscribedFirst' },
] as const;

export function searchText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function buildingNames(user: PlatformUser, names: ReadonlyMap<string, string>): string {
  return user.buildingIds
    .map((id) => names.get(id))
    .filter(Boolean)
    .join(', ');
}

@Component({
  selector: 'rumi-platform-directory',
  imports: [
    DataState,
    DatePipe,
    MatButtonModule,
    MatMenuModule,
    MatTooltipModule,
    PlatformControl,
    TranslatePipe,
  ],
  styleUrl: './platform-directory.scss',
  templateUrl: './platform-directory.html',
})
export class PlatformDirectory {
  protected readonly operations = inject(PlatformOperations);
  protected readonly language = inject(Languages);
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  protected readonly roles = roles;
  protected readonly statuses = ['ACTIVE', 'INVITED', 'SUSPENDED', 'ANONYMIZED', 'EXPIRED'];
  protected readonly search = signal('');
  protected readonly role = signal('');
  protected readonly status = signal('');
  protected readonly subscribed = signal('');
  protected readonly order = signal<{ column: UserSort; descending: boolean }>({
    column: 'createdAt',
    descending: true,
  });
  protected readonly page = signal(0);
  protected readonly sortOptions = sortOptions;
  protected readonly activeSort = computed(
    () =>
      sortOptions.find(
        (item) =>
          item.column === this.order().column && item.descending === this.order().descending,
      )?.key ?? 'newest',
  );
  private readonly query = computed(() => {
    this.operations.revision();
    const order = this.order();
    const subscribed = this.subscribed();
    return {
      q: this.search(),
      role: this.role(),
      status: this.status(),
      subscribed: subscribed ? subscribed === 'yes' : undefined,
      sort: order.column,
      descending: order.descending,
      page: this.page(),
      size: pageSize,
    };
  });
  protected readonly liveDirectory = loadResource(
    this.query,
    (query) => this.operations.iam?.directory(query) ?? of(null),
  );
  private readonly livePage = computed(() => {
    const state = this.liveDirectory.state();
    return state.status === 'ready' ? state.data : null;
  });
  protected readonly ready = computed(() => !this.operations.iam || this.livePage() !== null);
  protected readonly total = computed(() =>
    this.operations.iam ? (this.livePage()?.totalElements ?? 0) : this.filtered().length,
  );

  private readonly activeBuildings = computed(
    () =>
      new Set(
        this.operations
          .snapshot()
          ?.subscriptions.filter((item) => item.status === 'ACTIVE')
          .map((item) => item.buildingId),
      ),
  );
  private readonly buildings = computed(
    () => new Map(this.operations.snapshot()?.buildings.map(({ id, name }) => [id, name])),
  );
  protected readonly filtered = computed(() => {
    const query = searchText(this.search());
    const role = this.role();
    const status = this.status();
    const subscribed = this.subscribed();
    const { column, descending } = this.order();
    const value = (user: PlatformUser) =>
      column === 'subscription'
        ? Number(this.hasActiveSubscription(user))
        : Date.parse(user[column] ?? '') || 0;

    return (this.operations.snapshot()?.users ?? [])
      .filter(
        (user) =>
          (!query ||
            searchText([user.name, user.email, this.buildingsFor(user)].join(' ')).includes(
              query,
            )) &&
          (!role || user.role === role) &&
          (!status || user.status === status) &&
          (!subscribed || this.hasActiveSubscription(user) === (subscribed === 'yes')),
      )
      .sort((a, b) => (value(a) - value(b)) * (descending ? -1 : 1) || a.id.localeCompare(b.id));
  });
  protected readonly lastPage = computed(() =>
    Math.max(0, (this.livePage()?.totalPages ?? Math.ceil(this.total() / pageSize)) - 1),
  );
  protected readonly pageIndex = computed(
    () => this.livePage()?.page ?? Math.min(this.page(), this.lastPage()),
  );
  protected readonly offset = computed(() => this.pageIndex() * pageSize);
  protected readonly visibleUsers = computed(() =>
    this.operations.iam
      ? (this.livePage()?.items ?? [])
      : this.filtered().slice(this.offset(), this.offset() + pageSize),
  );

  constructor() {
    effect(() => {
      const result = this.livePage();
      if (result && result.page === this.page() && result.page > this.lastPage()) {
        this.page.set(this.lastPage());
      }
    });
  }

  protected hasActiveSubscription(user: PlatformUser): boolean {
    return user.activeSubscription ?? user.buildingIds.some((id) => this.activeBuildings().has(id));
  }

  protected buildingsFor(user: PlatformUser): string {
    return buildingNames(user, this.buildings());
  }

  protected setFilter(filter: 'search' | 'role' | 'status' | 'subscribed', value: string): void {
    this[filter].set(value);
    this.page.set(0);
  }

  protected sort(column: UserSort): void {
    const current = this.order();
    this.order.set({
      column,
      descending: column !== current.column || !current.descending,
    });
    this.page.set(0);
  }

  protected selectSort(key: string): void {
    const order = sortOptions.find((item) => item.key === key);
    if (order) {
      this.order.set(order);
      this.page.set(0);
    }
  }

  protected direction(column: UserSort): 'ascending' | 'descending' | null {
    const sort = this.order();
    return sort.column === column ? (sort.descending ? 'descending' : 'ascending') : null;
  }

  protected openRow(event: Event, user: PlatformUser): void {
    if (event.target instanceof Element && !event.target.closest('button, .user-actions'))
      this.openUser(user);
  }

  protected openUser(user: PlatformUser): void {
    this.dialog.open(PlatformDetails, {
      data: { kind: 'user', id: user.id, operations: this.operations },
      injector: this.injector,
      width: '34rem',
      maxWidth: '100vw',
      height: '100dvh',
      maxHeight: '100dvh',
      position: { right: '0', top: '0' },
      panelClass: 'platform-detail-panel',
    });
  }

  protected sendReset(user: PlatformUser): void {
    if (this.operations.iam && user.status !== 'ACTIVE') return;
    this.operations.write('sendReset', () => ({ type: 'sendReset', targetId: user.id }), {
      target: user.email,
    });
  }

  protected revocationDisabled(user: PlatformUser): boolean {
    return (
      this.operations.busy() ||
      user.id === this.operations.actorId() ||
      !this.operations.allowed('revokeSessions')
    );
  }

  protected revokeSessions(user: PlatformUser): void {
    if (this.revocationDisabled(user)) return;
    this.operations.write('revokeSessions', () => ({ type: 'revokeSessions', targetId: user.id }), {
      target: user.email,
      confirmation: user.email,
    });
  }

  protected newUser(): void {
    this.operations.write(
      'createUser',
      (values) => ({
        type: 'createUser',
        fullName: values['name'],
        email: values['email'],
        role: values['role'] as RegistrationRole,
      }),
      {
        fields: [
          { name: 'name', label: 'platform.name' },
          { name: 'email', label: 'auth.email', type: 'email' },
          {
            name: 'role',
            label: 'platform.userType',
            value: 'RESIDENT',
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
}
