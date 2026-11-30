import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionStore } from '../../../core/auth/session-store';
import { DemoRecords } from '../../../core/config/demo-records';
import { Session } from '../../iam/domain/auth';
import { PlatformCommand } from '../domain/platform';
import { MockPlatformGateway } from './mock-platform-gateway';

const administrator: Session = {
  role: 'PLATFORM_ADMIN',
  email: 'platform@rumi.test',
  userId: 'demo-platform',
  expiresAt: '2099-01-01T00:00:00Z',
  token: 'test',
  buildingIds: [],
};
const support: Session = {
  ...administrator,
  role: 'PLATFORM_SUPPORT',
  email: 'platform-support@rumi.test',
  userId: 'demo-platform-support',
};

let actor: Session;
let api: MockPlatformGateway;
const allowed = { reason: 'Request verified', confirmation: 'ana.torres@example.test' };
const adminCommands: PlatformCommand[] = [
  { type: 'createUser', email: 'new@example.test', name: 'New user', role: 'RESIDENT' },
  {
    type: 'createSupport',
    email: 'new-support@example.test',
    name: 'New support',
    expiresAt: '2099-01-01T00:00:00Z',
  },
  { type: 'changeRole', targetId: 'user-1', role: 'RESIDENT', expiresAt: null },
  { type: 'suspendUser', targetId: 'user-1' },
  { type: 'reactivateUser', targetId: 'user-1' },
  { type: 'revokeSessions', targetId: 'user-1' },
  { type: 'anonymize', targetId: 'user-1' },
  {
    type: 'editSubscription',
    targetId: 'subscription-1',
    status: 'CANCELLED',
    startsAt: null,
    expiresAt: null,
  },
  { type: 'suspendBuilding', targetId: 'miraflores' },
  { type: 'reactivateBuilding', targetId: 'miraflores' },
  { type: 'changeAdministrator', targetId: 'miraflores', administratorId: 'user-4' },
  { type: 'sendSms', body: 'Mensaje de prueba' },
];
beforeEach(() => {
  actor = support;
  const values = new Map<string, unknown>();
  TestBed.configureTestingModule({
    providers: [
      { provide: SessionStore, useValue: { current: () => actor } },
      {
        provide: DemoRecords,
        useValue: {
          read: vi.fn((key: string, fallback: unknown) =>
            structuredClone(values.get(key) ?? fallback),
          ),
          write: vi.fn((key: string, data: unknown) => values.set(key, structuredClone(data))),
        },
      },
    ],
  });
  api = TestBed.inject(MockPlatformGateway);
});

describe('platform write permissions', () => {
  it.each(adminCommands)('denies a direct support call to $type', async (command) => {
    await expect(firstValueFrom(api.execute(command, allowed))).rejects.toMatchObject({
      status: 403,
    });
    expect(TestBed.inject(DemoRecords).write).not.toHaveBeenCalled();
  });

  it('checks that the stored account role matches the session role', async () => {
    actor = { ...support, role: 'PLATFORM_ADMIN' };
    await expect(firstValueFrom(api.execute(adminCommands[0], allowed))).rejects.toMatchObject({
      status: 403,
    });
  });

  it('allows support to edit safe fields, resend links, and send email with audit', async () => {
    await firstValueFrom(
      api.execute(
        { type: 'editUser', targetId: 'user-1', name: 'Ana Torres QA', phone: '' },
        allowed,
      ),
    );
    await firstValueFrom(api.execute({ type: 'sendReset', targetId: 'user-1' }, allowed));
    await firstValueFrom(api.execute({ type: 'sendInvite', targetId: 'user-1' }, allowed));
    await firstValueFrom(
      api.execute(
        {
          type: 'sendEmail',
          targetId: 'user-1',
          subject: 'Update',
          body: 'Hello',
          attachment: null,
        },
        allowed,
      ),
    );
    const state = await firstValueFrom(api.snapshot());
    expect(state?.users.find((user) => user.id === 'user-1')?.name).toBe('Ana Torres QA');
    expect(
      state?.audit.slice(0, 4).map((entry) => [entry.action, entry.actorRole, entry.reason]),
    ).toEqual(
      ['sendEmail', 'sendInvite', 'sendReset', 'editUser'].map((action) => [
        action,
        'PLATFORM_SUPPORT',
        allowed.reason,
      ]),
    );
  });

  it('requires a nonblank reason and exact destructive confirmation', async () => {
    actor = administrator;
    const command: PlatformCommand = { type: 'suspendUser', targetId: 'user-1' };
    await expect(
      firstValueFrom(api.execute(command, { ...allowed, reason: '  ' })),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      firstValueFrom(api.execute(command, { ...allowed, confirmation: 'different address' })),
    ).rejects.toMatchObject({ status: 400 });
    await firstValueFrom(api.execute(command, allowed));
    const state = await firstValueFrom(api.snapshot());
    expect(state?.users.find((user) => user.id === 'user-1')?.status).toBe('SUSPENDED');
  });
});
