import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { defer, delay, of } from 'rxjs';
import { SessionStore } from '../../../core/auth/session-store';
import { DemoRecords } from '../../../core/config/demo-records';
import { gatewayError } from '../../../core/http/gateway';
import { BuildingGateway, BuildingResidentRemoval } from '../application/building-gateway';
import {
  Building,
  BuildingInput,
  BuildingResident,
  Invitation,
  Occupancy,
  Sensor,
  SensorStatus,
  SensorType,
} from '../domain/building';

const buildings: Building[] = [
  {
    id: '71fb9c9a-8a11-44b9-9a21-c6b8af31dde7',
    name: 'Edificio Miraflores',
    address: 'Av. 28 de Julio, Miraflores, Lima',
    floors: 12,
    constructionYear: 2016,
    units: 48,
    status: 'ACTIVE',
    administratorUserId: 'demo-admin',
  },
  {
    id: 'de7dc5a8-f4b6-4d6d-affa-1b8ca4903845',
    name: 'Edificio San Isidro',
    address: 'Av. Los Conquistadores, San Isidro, Lima',
    floors: 10,
    constructionYear: 2019,
    units: 40,
    status: 'ACTIVE',
    administratorUserId: 'demo-admin',
  },
];

interface ResidentRecord extends BuildingResident {
  buildingId: string;
}

const residentSeeds: ResidentRecord[] = [
  {
    buildingId: buildings[0].id,
    userId: 'demo-resident',
    fullName: 'Lucía Mendoza',
    occupancy: 'OWNER',
    joinedAt: '2026-11-02T14:00:00Z',
  },
  {
    buildingId: buildings[0].id,
    userId: 'demo-tenant',
    fullName: 'Diego Ramos',
    occupancy: 'TENANT',
    joinedAt: '2026-11-16T21:30:00Z',
  },
];

interface StoredInvitation {
  invitation: Invitation;
  digest: string;
}

async function digest(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

@Injectable({ providedIn: 'root' })
export class MockBuildingGateway extends BuildingGateway implements BuildingResidentRemoval {
  private readonly records = inject(DemoRecords);
  private readonly sessions = inject(SessionStore);
  private readonly document = inject(DOCUMENT);

  override details(id: string) {
    return defer(() => {
      const building = this.records.read('buildings', buildings).find((item) => item.id === id);
      if (!building) throw gatewayError(404);
      return of(building);
    }).pipe(delay(150));
  }

  override create(input: BuildingInput) {
    return defer(() => {
      const user = this.sessions.current();
      if (user?.role !== 'ADMINISTRATOR') throw gatewayError(403);
      const building: Building = {
        ...input,
        id: crypto.randomUUID(),
        administratorUserId: user.userId,
        status: 'PENDING_SENSORS',
      };
      this.records.write('buildings', [...this.records.read('buildings', buildings), building]);
      this.records.assign(user.userId, building.id);
      return of(building);
    });
  }

  override sensors(id: string) {
    return defer(() => of(this.sensorRecords().filter((sensor) => sensor.buildingId === id))).pipe(
      delay(150),
    );
  }

  override addSensor(id: string, zone: string, type: SensorType) {
    return defer(() => {
      const sensor: Sensor = {
        id: crypto.randomUUID(),
        buildingId: id,
        zone,
        type,
        status: 'PENDING',
      };
      this.records.write('sensors', [...this.sensorRecords(), sensor]);
      return of(sensor);
    });
  }

  override updateSensor(id: string, status: SensorStatus) {
    return defer(() => {
      const records = this.sensorRecords();
      const sensor = records.find((item) => item.id === id);
      if (!sensor) throw gatewayError(404);
      const updated = { ...sensor, status };
      this.records.write(
        'sensors',
        records.map((item) => (item.id === id ? updated : item)),
      );
      if (status === 'ACTIVE') {
        const registered = this.records.read('buildings', buildings);
        this.records.write(
          'buildings',
          registered.map((item) =>
            item.id === sensor.buildingId ? { ...item, status: 'ACTIVE' } : item,
          ),
        );
      }
      return of(updated);
    });
  }

  override residents(id: string) {
    return defer(() => {
      this.requireAdministrator(id);
      return of(this.residentRecords().filter((resident) => resident.buildingId === id));
    }).pipe(delay(140));
  }

  removeResident(buildingId: string, userId: string, reason: string) {
    return defer(() => {
      this.requireAdministrator(buildingId);
      const residents = this.residentRecords();
      const removed = residents.find(
        (resident) => resident.buildingId === buildingId && resident.userId === userId,
      );
      if (!removed) throw gatewayError(404);
      if (!reason.trim()) throw gatewayError(400);

      this.records.write(
        'building-residents',
        residents.filter((resident) => resident !== removed),
      );
      this.records.removeMembership(userId, buildingId);
      return of(undefined);
    });
  }

  override invitations(id: string) {
    return defer(() =>
      of(
        this.invitationRecords()
          .filter(({ invitation }) => invitation.buildingId === id)
          .map(({ invitation }) => ({
            ...invitation,
            status:
              invitation.status === 'PENDING' && Date.parse(invitation.expiresAt) <= Date.now()
                ? ('EXPIRED' as const)
                : invitation.status,
          })),
      ),
    ).pipe(delay(140));
  }

  override invite(id: string, occupancy: Occupancy) {
    return defer(async () => {
      const token = crypto.randomUUID() + crypto.randomUUID();
      const now = new Date();
      const invitation: Invitation = {
        id: crypto.randomUUID(),
        buildingId: id,
        occupancy,
        status: 'PENDING',
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + 48 * 3_600_000).toISOString(),
      };
      const tokenDigest = await digest(token);
      this.records.write('invitations', [
        ...this.invitationRecords(),
        { invitation, digest: tokenDigest },
      ]);
      const invitationUrl = new URL('invitation', this.document.baseURI);
      invitationUrl.hash = new URLSearchParams({ token }).toString();
      return { ...invitation, token, invitationUrl: invitationUrl.href };
    });
  }

  override accept(token: string) {
    return defer(async () => {
      const user = this.sessions.current();
      if (user?.role !== 'RESIDENT') throw gatewayError(403);
      const tokenDigest = await digest(token);
      const records = this.invitationRecords();
      const match = records.find((item) => item.digest === tokenDigest);
      if (!match) throw gatewayError(404);
      const invitation = match.invitation;
      if (
        invitation.status === 'USED' ||
        user.buildingIds.includes(invitation.buildingId) ||
        this.records.membership(user.userId).includes(invitation.buildingId)
      )
        throw gatewayError(409);
      if (Date.parse(invitation.expiresAt) <= Date.now()) throw gatewayError(410);
      const joinedAt = new Date().toISOString();
      const updated: Invitation = { ...invitation, status: 'USED', usedAt: joinedAt };
      this.records.write(
        'invitations',
        records.map((item) =>
          item.digest === tokenDigest ? { ...item, invitation: updated } : item,
        ),
      );
      this.records.assign(user.userId, invitation.buildingId);
      this.records.write('building-residents', [
        ...this.residentRecords(),
        {
          userId: user.userId,
          fullName: this.records.read('resident-name.' + user.userId, user.email),
          buildingId: invitation.buildingId,
          occupancy: invitation.occupancy,
          joinedAt,
        },
      ]);
      return { buildingId: invitation.buildingId, occupancy: invitation.occupancy, joinedAt };
    });
  }

  private requireAdministrator(buildingId: string): void {
    const account = this.sessions.current();
    if (account?.role !== 'ADMINISTRATOR' || !account.buildingIds.includes(buildingId)) {
      throw gatewayError(403);
    }
  }

  private residentRecords(): ResidentRecord[] {
    return this.records.read('building-residents', residentSeeds);
  }

  private invitationRecords(): StoredInvitation[] {
    return this.records.read<StoredInvitation[]>('invitations', []);
  }

  private sensorRecords(): Sensor[] {
    const seeds = buildings.flatMap((building) =>
      ['Base', 'Piso medio', 'Azotea'].map((zone, i): Sensor => ({
        id: building.id + '-' + i,
        buildingId: building.id,
        zone,
        type: i === 2 ? 'INCLINOMETER' : 'ACCELEROMETER',
        status: i === 1 ? 'PENDING' : 'ACTIVE',
      })),
    );
    return this.records.read<Sensor[]>('sensors', seeds);
  }
}
