import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { expand, forkJoin, map, Observable, of, reduce } from 'rxjs';
import { endpoint, gatewayError, inlineHttpErrors } from '../../../core/http/gateway';
import { PlatformGateway } from '../application/platform-gateway';
import {
  AuditEntry,
  AuditFilters,
  AuditPage,
  emptyPlatformSnapshot,
  PlatformBuilding,
  PlatformCommand,
  PlatformSection,
  PlatformSnapshot,
  PlatformSubscription,
  PlatformSummary,
  PlatformUser,
  SmsCampaign,
  SmsPreview,
  SmsTemplateRequest,
  WriteAuthorization,
} from '../domain/platform';
import { isPlatformId, validAuditFilters } from '../domain/platform-iam';
import { requiresConfirmation, validPlatformReason } from '../domain/platform-permissions';

type Page<T> =
  | T[]
  | { items: T[]; total: number; hasNext?: boolean }
  | { content: T[]; totalElements: number; last?: boolean };
type UserDto = Omit<
  PlatformUser,
  'name' | 'phone' | 'lastAccessAt' | 'supportExpiresAt' | 'smsConsent' | 'buildingIds'
> & {
  fullName: string;
  maskedPhone?: string | null;
  lastLoginAt?: string | null;
  accessExpiresAt?: string | null;
  buildingIds?: string[];
};
type BuildingDto = Omit<PlatformBuilding, 'administratorId' | 'subscription'> & {
  administratorId?: string;
  administrator?: { id: string; fullName: string };
  subscription?: SubscriptionDto | null;
};
type SubscriptionDto = Omit<PlatformSubscription, 'plan'> & {
  planCode: PlatformSubscription['plan'];
};
interface AuditDto {
  id: string;
  type: string;
  source: string;
  occurredAt: string;
  actorId: string | null;
  actorRole: AuditEntry['actorRole'];
  subjectUserId: string | null;
  subjectBuildingId: string | null;
  reason: string | null;
}
interface AuditPageDto {
  items: AuditDto[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

function summarizePage<T>(data: Page<T>, offset: number) {
  if (Array.isArray(data)) return { items: data, total: data.length, hasNext: false };
  if ('content' in data)
    return {
      items: data.content,
      total: data.totalElements,
      hasNext:
        data.last === undefined ? offset + data.content.length < data.totalElements : !data.last,
    };
  return { ...data, hasNext: data.hasNext ?? offset + data.items.length < data.total };
}

function userView(dto: UserDto): PlatformUser {
  return {
    id: dto.id,
    name: dto.fullName,
    email: dto.email,
    phone: dto.maskedPhone ?? '',
    role: dto.role,
    status: dto.status,
    buildingIds: dto.buildingIds ?? [],
    createdAt: dto.createdAt,
    lastAccessAt: dto.lastLoginAt ?? null,
    sessionsRevokedAt: dto.sessionsRevokedAt,
    supportExpiresAt: dto.accessExpiresAt ?? null,
    smsConsent: false,
  };
}

function subscriptionView(dto: SubscriptionDto): PlatformSubscription {
  return {
    id: dto.id,
    buildingId: dto.buildingId,
    plan: dto.planCode,
    status: dto.status,
    startsAt: dto.startsAt,
    expiresAt: dto.expiresAt,
    amount: dto.amount,
    paymentMethod: dto.paymentMethod,
  };
}

function buildingView(dto: BuildingDto): PlatformBuilding {
  return {
    id: dto.id,
    name: dto.name,
    address: dto.address,
    status: dto.status,
    sensorCount: dto.sensorCount,
    residentCount: dto.residentCount,
    administratorId: dto.administrator?.id ?? dto.administratorId ?? '',
    administratorName: dto.administrator?.fullName ?? dto.administratorName,
    subscription: dto.subscription ? subscriptionView(dto.subscription) : dto.subscription,
  };
}

const auditLabels: Record<string, string> = {
  PLATFORM_SESSIONS_REVOKED: 'revokeSessions',
  PLATFORM_USER_SUSPENDED: 'suspendUser',
  PLATFORM_USER_REACTIVATED: 'reactivateUser',
  PLATFORM_USER_ANONYMIZED: 'anonymize',
  PLATFORM_USER_ROLE_CHANGED: 'changeRole',
  PLATFORM_USER_CREATED: 'createUser',
  PLATFORM_USER_NAME_UPDATED: 'editUser',
  PLATFORM_USER_PHONE_REMOVED: 'removePhone',
  PLATFORM_SUPPORT_ACCESS_CREATED: 'createSupport',
  PLATFORM_SUPPORT_ACCESS_EXPIRED: 'supportExpired',
  PLATFORM_BUILDING_SUSPENDED: 'suspendBuilding',
  PLATFORM_BUILDING_REACTIVATED: 'reactivateBuilding',
  PLATFORM_BUILDING_ADMINISTRATOR_CHANGED: 'changeAdministrator',
  PLATFORM_SUBSCRIPTION_UPDATED: 'editSubscription',
  PLATFORM_PASSWORD_RESET_SENT: 'sendReset',
  PLATFORM_ACTIVATION_SENT: 'sendInvite',
  PLATFORM_EMAIL_SENT: 'sendEmail',
  PLATFORM_SMS_SENT: 'sendSms',
};

export function auditType(action: string): string {
  return Object.keys(auditLabels).find((key) => auditLabels[key] === action) ?? action;
}

@Injectable({ providedIn: 'root' })
export class HttpPlatformGateway extends PlatformGateway {
  private readonly http = inject(HttpClient);
  readonly demo = false;

  override snapshot(section: PlatformSection): Observable<PlatformSnapshot> {
    const empty = emptyPlatformSnapshot();
    if (section === 'overview') {
      return forkJoin({
        users: this.get<PlatformSummary['users']>('/users/summary'),
        buildings: this.get<PlatformSummary['buildings']>('/buildings/summary'),
        subscriptions: this.get<PlatformSummary['subscriptions']>('/subscriptions/summary'),
      }).pipe(map((summary) => ({ ...empty, summary })));
    }
    if (section === 'support') {
      return this.readAll<UserDto>('/support-accounts').pipe(
        map((rows) => ({ ...empty, users: rows.map(userView) })),
      );
    }
    const users =
      section === 'subscriptions'
        ? of([])
        : this.readAll<UserDto>('/users').pipe(map((rows) => rows.map(userView)));
    const buildings =
      section === 'audit' || section === 'communications'
        ? of([])
        : this.readAll<BuildingDto>('/buildings').pipe(map((rows) => rows.map(buildingView)));
    const subscriptions =
      section === 'audit' || section === 'communications'
        ? of([])
        : this.readAll<SubscriptionDto>('/subscriptions').pipe(
            map((rows) => rows.map(subscriptionView)),
          );

    return forkJoin({ users, buildings, subscriptions }).pipe(
      map((records) => ({ ...empty, ...records })),
    );
  }

  override user(id: string) {
    return this.get<UserDto>('/users/' + encodeURIComponent(id)).pipe(map(userView));
  }

  override building(id: string) {
    return this.get<BuildingDto>('/buildings/' + encodeURIComponent(id)).pipe(map(buildingView));
  }

  override audit(filters: AuditFilters): Observable<AuditPage> {
    const { timelineUserId, actorId, subjectUserId, from, to, types, page, size = 20 } = filters;
    if (
      !validAuditFilters(filters) ||
      [timelineUserId, actorId, subjectUserId].some((id) => id && !isPlatformId(id))
    ) {
      throw gatewayError(400);
    }
    const entries = {
      actorId: timelineUserId ? undefined : actorId,
      subjectUserId: timelineUserId ? undefined : subjectUserId,
      from,
      to,
    };
    let params = new HttpParams().set('page', page).set('size', size);
    for (const [key, value] of Object.entries(entries)) {
      if (value) params = params.set(key, value);
    }
    for (const type of types?.split(',') ?? []) {
      params = params.append('types', auditType(type));
    }
    const path = timelineUserId ? '/audit/users/' + encodeURIComponent(timelineUserId) : '/audit';
    return this.get<AuditPageDto>(path, params).pipe(
      map((response) => ({
        total: response.totalElements,
        hasNext: response.page + 1 < response.totalPages,
        items: response.items.map((row) => ({
          id: row.id,
          actorRole: row.actorRole,
          action: auditLabels[row.type] ?? row.type,
          actorId: row.actorId,
          actor: '',
          source: row.source,
          targetId: row.subjectUserId ?? row.subjectBuildingId,
          subjectUserId: row.subjectUserId,
          target: null,
          reason: row.reason,
          occurredAt: row.occurredAt,
        })),
      })),
    );
  }

  override previewSms(request: SmsTemplateRequest) {
    return this.send<SmsPreview>('POST', '/communications/sms/preview', request);
  }

  override execute(
    command: PlatformCommand,
    authorization: WriteAuthorization,
  ): Observable<void | SmsCampaign> {
    const reason = authorization.reason.trim();
    if (!validPlatformReason(reason)) throw gatewayError(400);
    const id = 'targetId' in command ? encodeURIComponent(command.targetId) : '';
    const user = '/users/' + id;
    const building = '/buildings/' + id;
    const confirmed = {
      reason,
      confirm: authorization.confirm,
      confirmTarget: authorization.confirmTarget,
    };
    if (
      command.type !== 'revokeSessions' &&
      requiresConfirmation(command.type) &&
      (!confirmed.confirm ||
        !('targetId' in command) ||
        confirmed.confirmTarget !== command.targetId)
    ) {
      throw gatewayError(400);
    }
    switch (command.type) {
      case 'createUser':
        return this.mutate('POST', '/users', {
          fullName: command.fullName,
          email: command.email,
          role: command.role,
          reason,
        });
      case 'createSupport':
        return this.mutate('POST', '/support-accounts', {
          fullName: command.fullName,
          email: command.email,
          accessExpiresAt: command.accessExpiresAt,
          reason,
        });
      case 'editUser':
        return this.mutate('PATCH', user, { fullName: command.fullName, reason });
      case 'removePhone':
        return this.mutate('DELETE', user + '/alert-phone', { reason });
      case 'changeRole':
        return this.mutate('PATCH', user + '/role', { role: command.role, reason });
      case 'suspendUser':
        return this.mutate('POST', user + '/suspension', confirmed);
      case 'reactivateUser':
        return this.mutate('DELETE', user + '/suspension', { reason });
      case 'revokeSessions':
        return this.mutate('POST', user + '/session-revocation', { reason });
      case 'anonymize':
        return this.mutate('POST', user + '/anonymization', confirmed);
      case 'sendReset':
        return this.mutate('POST', user + '/password-reset', { reason });
      case 'sendInvite':
        return this.mutate('POST', user + '/activation', { reason });
      case 'editSubscription': {
        const { status, startsAt, expiresAt } = command;
        return this.mutate('PATCH', '/subscriptions/' + id, {
          status,
          startsAt,
          expiresAt,
          reason,
        });
      }
      case 'suspendBuilding':
        return this.mutate('POST', building + '/suspension', confirmed);
      case 'reactivateBuilding':
        return this.mutate('DELETE', building + '/suspension', { reason });
      case 'changeAdministrator':
        return this.mutate('PUT', building + '/administrator', {
          administratorId: command.administratorId,
          ...confirmed,
        });
      case 'sendEmail': {
        const body = new FormData();
        body.append('userId', command.targetId);
        body.append('subject', command.subject);
        body.append('body', command.body);
        body.append('reason', reason);
        if (command.attachment) body.append('attachment', command.attachment);
        return this.mutate('POST', '/communications/email', body);
      }
      case 'sendSms':
        if (authorization.confirm !== true) throw gatewayError(400);
        return this.send<SmsCampaign>('POST', '/communications/sms', {
          previewId: command.previewId,
          reason,
          confirm: true,
        });
    }
  }

  private readAll<T>(path: string): Observable<T[]> {
    const size = 100;
    const read = (page: number) =>
      this.get<Page<T>>(path, new HttpParams().set('page', page).set('size', size)).pipe(
        map((result) => summarizePage(result, page * size)),
      );

    return read(0).pipe(
      expand((result, index) => (result.hasNext && result.items.length ? read(index + 1) : of())),
      reduce((items, result) => [...items, ...result.items], [] as T[]),
    );
  }

  private get<T>(path: string, params?: HttpParams) {
    return this.http.get<T>(endpoint('/platform' + path), {
      params,
      context: new HttpContext().set(inlineHttpErrors, true),
    });
  }

  private mutate(method: string, path: string, body: object) {
    return this.send(method, path, body).pipe(map(() => undefined));
  }

  private send<T = void>(method: string, path: string, body: object) {
    return this.http.request<T>(method, endpoint('/platform' + path), {
      body,
      context: new HttpContext().set(inlineHttpErrors, true),
    });
  }
}
