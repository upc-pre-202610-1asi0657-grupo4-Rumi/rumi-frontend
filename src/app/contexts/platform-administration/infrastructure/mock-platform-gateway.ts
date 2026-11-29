import { Injectable, inject } from '@angular/core';
import { defer, forkJoin, map, of } from 'rxjs';
import { SessionStore } from '../../../core/auth/session-store';
import { DemoRecords } from '../../../core/config/demo-records';
import { gatewayError } from '../../../core/http/gateway';
import { BuildingGateway } from '../../building-management/application/building-gateway';
import { AlertGateway } from '../../notification/application/alert-gateway';
import { PlatformGateway } from '../application/platform-gateway';
import { AuditEntry, PlatformAction, PlatformSnapshot, SupportAccess } from '../domain/platform';

const sample: PlatformSnapshot = {
  buildings: [
    {
      id: '71fb9c9a-8a11-44b9-9a21-c6b8af31dde7',
      name: 'Edificio Miraflores',
      status: 'ACTIVE',
      administratorId: 'admin-one',
    },
    {
      id: 'de7dc5a8-f4b6-4d6d-affa-1b8ca4903845',
      name: 'Edificio San Isidro',
      status: 'ACTIVE',
      administratorId: 'admin-two',
    },
  ],
  users: [
    { id: 'admin-one', name: 'Ana Torres', role: 'ADMINISTRATOR', status: 'ACTIVE' },
    { id: 'admin-two', name: 'Javier Rojas', role: 'ADMINISTRATOR', status: 'ACTIVE' },
    { id: 'resident-one', name: 'Cuenta de residente 01', role: 'RESIDENT', status: 'ACTIVE' },
  ],
  subscriptions: [
    {
      id: 'subscription-one',
      buildingId: '71fb9c9a-8a11-44b9-9a21-c6b8af31dde7',
      plan: 'ANNUAL',
      status: 'ACTIVE',
    },
    {
      id: 'subscription-two',
      buildingId: 'de7dc5a8-f4b6-4d6d-affa-1b8ca4903845',
      plan: 'MONTHLY',
      status: 'PENDING_PAYMENT',
    },
  ],
  audit: [],
};

@Injectable({ providedIn: 'root' })
export class MockPlatformGateway extends PlatformGateway {
  private readonly records = inject(DemoRecords);
  private readonly sessions = inject(SessionStore);
  private readonly buildings = inject(BuildingGateway);
  private readonly alerts = inject(AlertGateway);
  readonly available = true;

  override snapshot() {
    return defer(() => {
      this.actor();
      return of(this.state());
    });
  }

  override change(action: PlatformAction, id: string, reason: string, administratorId?: string) {
    return defer(() => {
      const actor = this.actor();
      if (!reason.trim()) throw gatewayError(400);
      const state = this.state();
      if (action === 'revoke' || action === 'restore') {
        if (!state.users.some((user) => user.id === id)) throw gatewayError(404);
        state.users = state.users.map((user) =>
          user.id === id ? { ...user, status: action === 'revoke' ? 'REVOKED' : 'ACTIVE' } : user,
        );
      } else {
        if (!state.buildings.some((building) => building.id === id)) throw gatewayError(404);
        if (action === 'changeAdmin') {
          if (
            !administratorId ||
            !state.users.some(
              (user) =>
                user.id === administratorId &&
                user.role === 'ADMINISTRATOR' &&
                user.status === 'ACTIVE',
            )
          )
            throw gatewayError(400);
          state.buildings = state.buildings.map((building) =>
            building.id === id ? { ...building, administratorId } : building,
          );
        } else {
          state.buildings = state.buildings.map((building) =>
            building.id === id
              ? { ...building, status: action === 'suspend' ? 'SUSPENDED' : 'ACTIVE' }
              : building,
          );
        }
      }
      this.audit(state, actor.email, action, id, reason);
      return of(undefined);
    });
  }

  override support() {
    return defer(() => {
      const actor = this.actor();
      const access = this.records.read<SupportAccess | null>('support.' + actor.userId, null);
      if (!access || Date.parse(access.expiresAt) <= Date.now()) return of(null);
      return forkJoin({
        sensors: this.buildings.sensors(access.buildingId),
        alerts: this.alerts.list(access.buildingId),
      }).pipe(
        map(({ sensors, alerts }) => ({
          ...access,
          activeSensors: sensors.filter((sensor) => sensor.status === 'ACTIVE').length,
          totalSensors: sensors.length,
          openAlerts: alerts.filter((alert) => alert.status === 'OPEN').length,
        })),
      );
    });
  }

  override openSupport(id: string, reason: string) {
    return defer(() => {
      const actor = this.actor();
      const state = this.state();
      if (!reason.trim()) throw gatewayError(400);
      if (!state.buildings.some((building) => building.id === id)) throw gatewayError(404);
      const access = {
        buildingId: id,
        reason: reason.trim(),
        expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      };
      this.records.write('support.' + actor.userId, access);
      this.audit(state, actor.email, 'openSupport', id, reason);
      return of(access);
    });
  }

  override closeSupport() {
    return defer(() => {
      const actor = this.actor();
      const access = this.records.read<SupportAccess | null>('support.' + actor.userId, null);
      this.records.write('support.' + actor.userId, null);
      if (access)
        this.audit(this.state(), actor.email, 'closeSupport', access.buildingId, access.reason);
      return of(undefined);
    });
  }

  private actor() {
    const session = this.sessions.current();
    if (session?.role !== 'PLATFORM_ADMIN') throw gatewayError(403);
    return session;
  }

  private state(): PlatformSnapshot {
    return this.records.read('platform', structuredClone(sample));
  }

  private audit(
    state: PlatformSnapshot,
    actor: string,
    action: AuditEntry['action'],
    target: string,
    reason: string,
  ): void {
    const event: AuditEntry = {
      id: crypto.randomUUID(),
      actor,
      action,
      target,
      reason: reason.trim(),
      occurredAt: new Date().toISOString(),
    };
    this.records.write('platform', { ...state, audit: [event, ...state.audit] });
  }
}
