import { Injectable, inject } from '@angular/core';
import { defer, delay, map, of } from 'rxjs';
import { SessionStore } from '../../../core/auth/session-store';
import { DemoRecords } from '../../../core/config/demo-records';
import { gatewayError } from '../../../core/http/gateway';
import { isPlatformRole } from '../../iam/domain/auth';
import { SeismicGateway } from '../../seismic/application/seismic-gateway';
import { platformSummary } from '../domain/platform-summary';
import { platformIam, PlatformGateway } from '../application/platform-gateway';
import { buildDemoSms, gsm7Length, pdfError, smsLimit } from '../domain/communications';
import {
  AuditEntry,
  PlatformCommand,
  PlatformSnapshot,
  PlatformUser,
  AuditFilters,
  maxSupportAccessMs,
  PlatformSection,
  SmsPreview,
  SmsTemplateRequest,
  WriteAuthorization,
} from '../domain/platform';
import {
  canWritePlatform,
  requiresConfirmation,
  validPlatformReason,
} from '../domain/platform-permissions';
import { platformDemoData } from './platform-demo-data';

const stateKey = 'platform-t10';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const auditPageSize = 20;

@Injectable({ providedIn: 'root' })
export class MockPlatformGateway extends PlatformGateway {
  private readonly records = inject(DemoRecords);
  private readonly sessions = inject(SessionStore);
  private readonly seed = platformDemoData();
  private readonly seismic = inject(SeismicGateway, { optional: true });
  private readonly previews = new Map<string, { preview: SmsPreview; ownerId: string }>();
  readonly demo = true;

  override snapshot(section: PlatformSection = 'users') {
    return defer(() => {
      const state = this.state();
      this.actor(state);
      return of(
        section === 'overview' || section === 'subscriptions'
          ? { ...state, summary: platformSummary(state) }
          : state,
      );
    }).pipe(delay(160));
  }

  override user(id: string) {
    return defer(() => {
      const state = this.state();
      this.actor(state);
      const user = state.users.find((row) => row.id === id);
      if (!user) throw gatewayError(404);
      return of(user);
    });
  }

  override building(id: string) {
    return defer(() => {
      const state = this.state();
      this.actor(state);
      const building = state.buildings.find((row) => row.id === id);
      if (!building) throw gatewayError(404);
      return of({
        ...building,
        administratorName: state.users.find((user) => user.id === building.administratorId)?.name,
        residentCount: state.users.filter(
          (user) => user.role === 'RESIDENT' && user.buildingIds.includes(id),
        ).length,
        subscription: state.subscriptions.find((item) => item.buildingId === id) ?? null,
      });
    });
  }

  override audit({
    actorId,
    subjectUserId,
    timelineUserId,
    types,
    from,
    to,
    page,
    size = auditPageSize,
  }: AuditFilters) {
    return defer(() => {
      const state = this.state();
      this.actor(state);
      const selectedTypes = types?.split(',') ?? [];
      const items = state.audit
        .filter(
          (entry) =>
            (!actorId || entry.actorId === actorId) &&
            (!subjectUserId || (entry.subjectUserId ?? entry.targetId) === subjectUserId) &&
            (!timelineUserId || (entry.subjectUserId ?? entry.targetId) === timelineUserId) &&
            (!selectedTypes.length || selectedTypes.includes(entry.action)) &&
            (!from || Date.parse(entry.occurredAt) >= Date.parse(from)) &&
            (!to || Date.parse(entry.occurredAt) < Date.parse(to)),
        )
        .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
      const start = page * size;
      return of({
        items: items.slice(start, start + size),
        total: items.length,
        hasNext: start + size < items.length,
      });
    });
  }

  override previewSms(request: SmsTemplateRequest) {
    return defer(() => {
      const actor = this.actor(this.state());
      if (!canWritePlatform(actor.role, 'sendSms')) throw gatewayError(403);
      const event =
        request.template === 'LATEST_EARTHQUAKE' ? (this.seismic?.latest() ?? of(null)) : of(null);

      return event.pipe(
        map((latest) => {
          const state = this.state();
          if (this.actor(state).userId !== actor.userId) throw gatewayError(403);
          const date = (value: string) =>
            new Intl.DateTimeFormat('es-PE', {
              dateStyle: 'short',
              timeStyle: 'short',
              hourCycle: 'h23',
              timeZone: 'America/Lima',
            })
              .format(new Date(value))
              .replace(/\s/g, ' ');
          let body: string;
          switch (request.template) {
            case 'LATEST_EARTHQUAKE':
              if (!latest) throw gatewayError(404);
              body =
                'Ultimo sismo ' +
                date(latest.occurredAt) +
                ' (Lima), magnitud ' +
                latest.magnitude +
                '.';
              break;
            case 'DRILL_SCHEDULED':
              if (!(Date.parse(request.params.scheduledAt) > Date.now())) throw gatewayError(400);
              body = 'Simulacro programado ' + date(request.params.scheduledAt) + ' (Lima).';
              break;
            case 'CHANNEL_TEST':
              body = 'Prueba del canal de SMS de emergencia.';
              break;
            default:
              throw gatewayError(400);
          }
          const text = buildDemoSms(body);
          const length = gsm7Length(text);
          if (length === null || length > smsLimit) throw gatewayError(400);
          const recipients = this.recipientCount(state);
          const preview: SmsPreview = {
            previewId: crypto.randomUUID(),
            text,
            length,
            recipients,
            estimatedCostUsd: Math.round(recipients * 6) / 100,
            expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
          };
          for (const [id, entry] of this.previews) {
            if (Date.parse(entry.preview.expiresAt) <= Date.now()) this.previews.delete(id);
          }
          this.previews.set(preview.previewId, { preview, ownerId: actor.userId });
          return preview;
        }),
      );
    });
  }

  override execute(command: PlatformCommand, authorization: WriteAuthorization) {
    return defer(async () => {
      const state = this.state();
      const actor = this.actor(state);
      if (!canWritePlatform(actor.role, command.type)) throw gatewayError(403);
      const reason = authorization.reason.trim();
      if (!validPlatformReason(reason)) throw gatewayError(400);
      if (
        requiresConfirmation(command.type) &&
        (!authorization.confirm ||
          !('targetId' in command) ||
          authorization.confirmTarget !== command.targetId)
      ) {
        throw gatewayError(400);
      }
      if (command.type === 'sendSms' && authorization.confirm !== true) throw gatewayError(400);
      if (
        command.type === 'sendEmail' &&
        command.attachment &&
        (await pdfError(command.attachment))
      ) {
        throw gatewayError(400);
      }

      // Revalidate the session and latest state after asynchronous attachment validation.
      const current = this.state();
      const writer = this.actor(current);
      if (writer.userId !== actor.userId || !canWritePlatform(writer.role, command.type)) {
        throw gatewayError(403);
      }
      const campaign =
        command.type === 'sendSms'
          ? this.campaign(command.previewId, writer.userId, current)
          : undefined;
      const affected =
        command.type === 'sendSms'
          ? { targetId: campaign?.campaignId ?? null, target: null }
          : this.apply(current, command, writer.userId);
      const subjectUserId =
        affected.targetId && current.users.some((user) => user.id === affected.targetId)
          ? affected.targetId
          : null;
      const event: AuditEntry = {
        id: crypto.randomUUID(),
        actorId: writer.userId,
        actor: writer.email,
        actorRole: writer.role,
        action: command.type,
        ...affected,
        subjectUserId,
        reason,
        occurredAt: new Date().toISOString(),
      };
      this.records.write(stateKey, { ...current, audit: [event, ...current.audit] });
      return campaign;
    });
  }

  private apply(
    state: PlatformSnapshot,
    command: Exclude<PlatformCommand, { type: 'sendSms' }>,
    actorId: string,
  ) {
    switch (command.type) {
      case 'createUser':
      case 'createSupport': {
        const email = command.email.trim().toLowerCase();
        const name = command.fullName.trim();
        if (!name || !emailPattern.test(email)) throw gatewayError(400);
        if (state.users.some((user) => user.email === email)) throw gatewayError(409);
        const expiresAt = command.type === 'createSupport' ? command.accessExpiresAt : null;
        if (command.type === 'createSupport') {
          const duration = Date.parse(command.accessExpiresAt) - Date.now();
          if (!(duration > 0 && duration <= maxSupportAccessMs)) throw gatewayError(400);
        }
        if (
          command.type === 'createUser' &&
          command.role !== 'ADMINISTRATOR' &&
          command.role !== 'RESIDENT'
        )
          throw gatewayError(400);
        const user: PlatformUser = {
          id: crypto.randomUUID(),
          name,
          email,
          phone: '',
          role: command.type === 'createSupport' ? 'PLATFORM_SUPPORT' : command.role,
          status: 'INVITED',
          buildingIds: [],
          createdAt: new Date().toISOString(),
          lastAccessAt: null,
          supportExpiresAt: expiresAt,
          smsConsent: false,
        };
        state.users.push(user);
        return { targetId: user.id, target: email };
      }
      case 'editSubscription': {
        const subscription = state.subscriptions.find((item) => item.id === command.targetId);
        if (!subscription) throw gatewayError(404);
        if (
          (command.startsAt && !Number.isFinite(Date.parse(command.startsAt))) ||
          (command.expiresAt && !Number.isFinite(Date.parse(command.expiresAt))) ||
          (command.startsAt &&
            command.expiresAt &&
            Date.parse(command.startsAt) > Date.parse(command.expiresAt))
        ) {
          throw gatewayError(400);
        }
        const { status, startsAt, expiresAt } = command;
        Object.assign(subscription, { status, startsAt, expiresAt });
        const building = state.buildings.find((item) => item.id === subscription.buildingId);
        return { targetId: subscription.id, target: building?.name ?? null };
      }
      case 'suspendBuilding':
      case 'reactivateBuilding':
      case 'changeAdministrator': {
        const building = state.buildings.find((item) => item.id === command.targetId);
        if (!building) throw gatewayError(404);
        if (command.type === 'changeAdministrator') {
          const admin = state.users.find((user) => user.id === command.administratorId);
          if (!admin || admin.role !== 'ADMINISTRATOR' || admin.status !== 'ACTIVE')
            throw gatewayError(400);
          const previous = state.users.find((user) => user.id === building.administratorId);
          if (previous)
            previous.buildingIds = previous.buildingIds.filter((id) => id !== building.id);
          building.administratorId = admin.id;
          admin.buildingIds = [...new Set([...admin.buildingIds, building.id])];
        } else {
          building.status = command.type === 'suspendBuilding' ? 'SUSPENDED' : 'ACTIVE';
        }
        return { targetId: building.id, target: building.name };
      }
      default:
        return this.applyUser(state, command, actorId);
    }
  }

  private applyUser(
    state: PlatformSnapshot,
    command: Extract<
      PlatformCommand,
      {
        type:
          | 'editUser'
          | 'changeRole'
          | 'suspendUser'
          | 'reactivateUser'
          | 'revokeSessions'
          | 'anonymize'
          | 'sendReset'
          | 'sendInvite'
          | 'sendEmail'
          | 'removePhone';
      }
    >,
    actorId: string,
  ) {
    const user = state.users.find((item) => item.id === command.targetId);
    if (!user || user.status === 'ANONYMIZED') throw gatewayError(404);
    if (user.id === actorId && requiresConfirmation(command.type)) throw gatewayError(409);
    switch (command.type) {
      case 'editUser':
        if (!command.fullName.trim()) throw gatewayError(400);
        user.name = command.fullName.trim();
        break;
      case 'removePhone':
        user.phone = '';
        user.smsConsent = false;
        break;
      case 'changeRole':
        if (command.role !== 'ADMINISTRATOR' && command.role !== 'RESIDENT')
          throw gatewayError(400);
        if (
          isPlatformRole(user.role) ||
          user.id === actorId ||
          (command.role !== 'ADMINISTRATOR' &&
            state.buildings.some((building) => building.administratorId === user.id))
        ) {
          throw gatewayError(409);
        }
        user.role = command.role;
        break;
      case 'suspendUser':
      case 'reactivateUser':
        user.status = command.type === 'suspendUser' ? 'SUSPENDED' : 'ACTIVE';
        break;
      case 'revokeSessions':
        user.sessionsRevokedAt = new Date().toISOString();
        break;
      case 'anonymize':
        if (state.buildings.some((building) => building.administratorId === user.id))
          throw gatewayError(409);
        Object.assign(user, {
          name: '',
          email: '',
          phone: '',
          status: 'ANONYMIZED',
          smsConsent: false,
          buildingIds: [],
          lastAccessAt: null,
          supportExpiresAt: null,
        });
        state.audit = state.audit.map((entry) => ({
          ...entry,
          target: entry.targetId === user.id ? null : entry.target,
          actor: entry.actorId === user.id ? '' : entry.actor,
        }));
        break;
      case 'sendEmail':
        if (!command.subject.trim() || !command.body.trim()) throw gatewayError(400);
        break;
    }
    return { targetId: user.id, target: user.email || null };
  }

  private recipientCount(state: PlatformSnapshot): number {
    return state.users.filter((user) => user.status === 'ACTIVE' && user.smsConsent).length;
  }

  private campaign(id: string, ownerId: string, state: PlatformSnapshot) {
    const quote = this.previews.get(id);
    if (!quote || quote.ownerId !== ownerId || Date.parse(quote.preview.expiresAt) <= Date.now()) {
      throw gatewayError(404);
    }
    const recipients = this.recipientCount(state);
    if (!recipients || recipients !== quote.preview.recipients) throw gatewayError(409);
    this.previews.delete(id);
    return { campaignId: crypto.randomUUID(), recipients };
  }

  private readonly liveIam = inject(platformIam, { optional: true });

  private actor(state: PlatformSnapshot) {
    const session = this.sessions.current();
    if (!session || !isPlatformRole(session.role)) throw gatewayError(403);
    if (this.liveIam) return { ...session, role: session.role };
    const actor = state.users.find((user) => user.id === session.userId);
    if (
      !actor ||
      actor.status !== 'ACTIVE' ||
      actor.role !== session.role ||
      (actor.supportExpiresAt && Date.parse(actor.supportExpiresAt) <= Date.now()) ||
      (actor.sessionsRevokedAt &&
        Date.parse(actor.sessionsRevokedAt) > (session.authenticatedAt ?? 0))
    ) {
      throw gatewayError(403);
    }
    return { ...session, role: session.role };
  }

  private state(): PlatformSnapshot {
    return this.records.read(stateKey, structuredClone(this.seed));
  }
}
