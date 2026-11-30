import { Injectable, inject } from '@angular/core';
import { defer, delay, of } from 'rxjs';
import { SessionStore } from '../../../core/auth/session-store';
import { DemoRecords } from '../../../core/config/demo-records';
import { gatewayError } from '../../../core/http/gateway';
import { isPlatformRole, isRole } from '../../iam/domain/auth';
import { PlatformGateway } from '../application/platform-gateway';
import { buildDemoSms, gsm7Length, pdfError, smsLimit } from '../domain/communications';
import {
  AuditEntry,
  PlatformCommand,
  PlatformSnapshot,
  PlatformUser,
  smsAudience,
  WriteAuthorization,
} from '../domain/platform';
import { canWritePlatform, requiresConfirmation } from '../domain/platform-permissions';
import { platformDemoData } from './platform-demo-data';

const stateKey = 'platform-t10';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+[1-9][0-9]{7,14}$/;

@Injectable({ providedIn: 'root' })
export class MockPlatformGateway extends PlatformGateway {
  private readonly records = inject(DemoRecords);
  private readonly sessions = inject(SessionStore);
  private readonly seed = platformDemoData();
  readonly available = true;

  override snapshot() {
    return defer(() => {
      const state = this.state();
      this.actor(state);
      return of(state);
    }).pipe(delay(160));
  }

  override execute(command: PlatformCommand, authorization: WriteAuthorization) {
    return defer(async () => {
      const state = this.state();
      const actor = this.actor(state);
      if (!canWritePlatform(actor.role, command.type)) throw gatewayError(403);
      const reason = authorization.reason.trim();
      if (!reason || reason.length > 300) throw gatewayError(400);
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
      const affected = this.apply(current, command, authorization.confirmation, writer.userId);
      const event: AuditEntry = {
        id: crypto.randomUUID(),
        actorId: writer.userId,
        actor: writer.email,
        actorRole: writer.role,
        action: command.type,
        ...affected,
        reason,
        occurredAt: new Date().toISOString(),
      };
      this.records.write(stateKey, { ...current, audit: [event, ...current.audit] });
    });
  }

  private apply(
    state: PlatformSnapshot,
    command: PlatformCommand,
    confirmation: string,
    actorId: string,
  ) {
    switch (command.type) {
      case 'createUser':
      case 'createSupport': {
        const email = command.email.trim().toLowerCase();
        const name = command.name.trim();
        if (!name || !emailPattern.test(email)) throw gatewayError(400);
        if (state.users.some((user) => user.email === email)) throw gatewayError(409);
        const expiresAt = command.type === 'createSupport' ? command.expiresAt : null;
        if (command.type === 'createSupport' && !(Date.parse(command.expiresAt) > Date.now()))
          throw gatewayError(400);
        if (command.type === 'createUser' && !isRole(command.role)) throw gatewayError(400);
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
      case 'sendSms': {
        const count = gsm7Length(buildDemoSms(command.body));
        if (
          !command.body.trim() ||
          count === null ||
          count > smsLimit ||
          !smsAudience(state).length
        )
          throw gatewayError(400);
        return { targetId: null, target: null };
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
        this.confirm(command, confirmation, building.name);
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
        return this.applyUser(state, command, confirmation, actorId);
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
          | 'sendEmail';
      }
    >,
    confirmation: string,
    actorId: string,
  ) {
    const user = state.users.find((item) => item.id === command.targetId);
    if (!user || user.status === 'ANONYMIZED') throw gatewayError(404);
    this.confirm(command, confirmation, user.email);
    if (user.id === actorId && requiresConfirmation(command.type)) throw gatewayError(409);
    switch (command.type) {
      case 'editUser':
        if (!command.name.trim() || (command.phone && !phonePattern.test(command.phone)))
          throw gatewayError(400);
        user.name = command.name.trim();
        user.phone = command.phone;
        break;
      case 'changeRole':
        if (!isRole(command.role)) throw gatewayError(400);
        if (
          user.id === actorId ||
          (command.role !== 'ADMINISTRATOR' &&
            state.buildings.some((building) => building.administratorId === user.id))
        ) {
          throw gatewayError(409);
        }
        if (
          command.role === 'PLATFORM_SUPPORT' &&
          !(Date.parse(command.expiresAt ?? '') > Date.now())
        ) {
          throw gatewayError(400);
        }
        user.role = command.role;
        user.supportExpiresAt = command.role === 'PLATFORM_SUPPORT' ? command.expiresAt : null;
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

  private confirm(command: PlatformCommand, confirmation: string, expected: string): void {
    if (requiresConfirmation(command.type) && confirmation.trim() !== expected)
      throw gatewayError(400);
  }

  private actor(state: PlatformSnapshot) {
    const session = this.sessions.current();
    if (!session || !isPlatformRole(session.role)) throw gatewayError(403);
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
