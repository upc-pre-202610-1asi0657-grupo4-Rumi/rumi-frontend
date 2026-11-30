import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PlatformCommand } from '../domain/platform';
import { HttpPlatformGateway } from './http-platform-gateway';

const prefix = '/api/v1/platform';
const reason = 'Solicitud verificada en mesa de ayuda';
const confirmed = { reason, confirm: true as const, confirmTarget: 'target' };
let api: HttpPlatformGateway;
let http: HttpTestingController;

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  api = TestBed.inject(HttpPlatformGateway);
  http = TestBed.inject(HttpTestingController);
});
afterEach(() => http.verify());

describe('T10 HTTP platform gateway', () => {
  it('requests all three summaries independently and joins their results', async () => {
    const result = firstValueFrom(api.snapshot('overview'));
    const users = http.expectOne({ method: 'GET', url: prefix + '/users/summary' });
    const buildings = http.expectOne({ method: 'GET', url: prefix + '/buildings/summary' });
    const subscriptions = http.expectOne({ method: 'GET', url: prefix + '/subscriptions/summary' });
    users.flush({
      total: 5,
      byRole: { RESIDENT: 5 },
      byStatus: { ACTIVE: 5 },
      signupsByMonth: [{ month: '2026-11', count: 5 }],
    });
    buildings.flush({ total: 2 });
    subscriptions.flush({ active: 1, expiring: 1, pending: 1, revenueThisMonth: 1990 });
    expect((await result).summary?.subscriptions.revenueThisMonth).toBe(1990);
  });

  const mutations: {
    command: PlatformCommand;
    method: string;
    path: string;
    body: object;
  }[] = [
    {
      command: {
        type: 'createUser',
        fullName: 'Prueba',
        email: 'qa@example.test',
        role: 'RESIDENT',
      },
      method: 'POST',
      path: '/users',
      body: { fullName: 'Prueba', email: 'qa@example.test', role: 'RESIDENT', reason },
    },
    {
      command: { type: 'editUser', targetId: 'target', fullName: 'Nombre legal' },
      method: 'PATCH',
      path: '/users/target',
      body: { fullName: 'Nombre legal', reason },
    },
    {
      command: { type: 'removePhone', targetId: 'target' },
      method: 'PATCH',
      path: '/users/target',
      body: { removeAlertPhone: true, reason },
    },
    {
      command: { type: 'changeRole', targetId: 'target', role: 'RESIDENT' },
      method: 'PATCH',
      path: '/users/target/role',
      body: { role: 'RESIDENT', ...confirmed },
    },
    {
      command: { type: 'suspendUser', targetId: 'target' },
      method: 'POST',
      path: '/users/target/suspension',
      body: confirmed,
    },
    {
      command: { type: 'reactivateUser', targetId: 'target' },
      method: 'DELETE',
      path: '/users/target/suspension',
      body: { reason },
    },
    {
      command: { type: 'revokeSessions', targetId: 'target' },
      method: 'POST',
      path: '/users/target/session-revocation',
      body: { reason },
    },
    {
      command: { type: 'anonymize', targetId: 'target' },
      method: 'POST',
      path: '/users/target/anonymization',
      body: confirmed,
    },
    {
      command: { type: 'sendInvite', targetId: 'target' },
      method: 'POST',
      path: '/users/target/activation',
      body: { reason },
    },
    {
      command: { type: 'sendReset', targetId: 'target' },
      method: 'POST',
      path: '/users/target/password-reset',
      body: { reason },
    },
    {
      command: { type: 'suspendBuilding', targetId: 'target' },
      method: 'POST',
      path: '/buildings/target/suspension',
      body: confirmed,
    },
    {
      command: { type: 'reactivateBuilding', targetId: 'target' },
      method: 'DELETE',
      path: '/buildings/target/suspension',
      body: { reason },
    },
    {
      command: { type: 'changeAdministrator', targetId: 'target', administratorId: 'manager' },
      method: 'PUT',
      path: '/buildings/target/administrator',
      body: { administratorId: 'manager', ...confirmed },
    },
    {
      command: {
        type: 'createSupport',
        fullName: 'Soporte QA',
        email: 'qa@example.test',
        accessExpiresAt: '2026-12-07T12:00:00Z',
      },
      method: 'POST',
      path: '/support-accounts',
      body: {
        fullName: 'Soporte QA',
        email: 'qa@example.test',
        accessExpiresAt: '2026-12-07T12:00:00Z',
        reason,
      },
    },
  ];
  it.each(mutations)(
    'uses $method $path with the contract body',
    async ({ command, method, path, body }) => {
      const result = firstValueFrom(api.execute(command, confirmed));
      const request = http.expectOne({ method, url: prefix + path });
      expect(request.request.body).toEqual(body);
      request.flush(null, { status: 204, statusText: 'No Content' });
      await result;
    },
  );

  it('loads backend pagination, mapped status filters, subscription indicators and masked detail', async () => {
    const row = {
      id: 'user-id',
      fullName: 'Ana Torres',
      email: 'ana@example.test',
      role: 'RESIDENT',
      status: 'PENDING_ACTIVATION',
      createdAt: '2026-11-30T10:00:00Z',
      lastLoginAt: null,
    };
    const list = firstValueFrom(
      api.directory({
        q: '  Ana  ',
        status: 'INVITED',
        role: 'RESIDENT',
        subscribed: false,
        sort: 'lastAccessAt',
        descending: false,
        page: 1,
        size: 8,
      }),
    );
    const directory = http.expectOne(({ url }) => url === prefix + '/users');
    expect(directory.request.params.get('q')).toBe('Ana');
    expect(directory.request.params.get('status')).toBe('PENDING_ACTIVATION');
    expect(directory.request.params.get('subscribed')).toBe('false');
    expect(directory.request.params.get('sort')).toBe('lastLoginAt');
    expect(directory.request.params.get('dir')).toBe('asc');
    directory.flush({
      items: [{ ...row, subscription: { active: false } }],
      page: 1,
      size: 8,
      totalElements: 9,
      totalPages: 2,
      totalsByRole: { RESIDENT: 9 },
    });
    expect(await list).toMatchObject({
      page: 1,
      totalElements: 9,
      totalPages: 2,
      items: [{ name: 'Ana Torres', status: 'INVITED', activeSubscription: false }],
    });

    const detail = firstValueFrom(api.user(row.id));
    http.expectOne(prefix + '/users/' + row.id).flush({
      ...row,
      alertPhone: '+51******565',
      buildingIds: ['building-id'],
      subscriptions: [{ active: true }],
    });
    expect(await detail).toMatchObject({
      phone: '+51******565',
      buildingIds: ['building-id'],
      activeSubscription: true,
    });
  });

  it('maps support account rows without relying on a role field', async () => {
    const result = firstValueFrom(api.supportAccounts());
    http.expectOne(prefix + '/support-accounts').flush([
      {
        id: 'support-id',
        fullName: 'Soporte',
        email: 'support@example.test',
        status: 'EXPIRED',
        accessExpiresAt: '2026-11-29T10:00:00Z',
        lastLoginAt: null,
        createdAt: '2026-11-20T10:00:00Z',
      },
    ]);
    expect(await result).toMatchObject([
      {
        role: 'PLATFORM_SUPPORT',
        status: 'EXPIRED',
        supportExpiresAt: '2026-11-29T10:00:00Z',
      },
    ]);
  });

  it('requires a matching target when changing a role', () => {
    expect(() =>
      api.execute({ type: 'changeRole', targetId: 'target', role: 'RESIDENT' }, { reason }),
    ).toThrow();
    http.expectNone(prefix + '/users/target/role');
  });

  it('rejects a mismatched confirmTarget before sending any write', () => {
    expect(() => api.execute({ type: 'anonymize', targetId: 'other' }, confirmed)).toThrow();
    http.expectNone(prefix + '/users/other/anonymization');
  });

  it('keeps anonymization conflicts distinct', async () => {
    const result = firstValueFrom(
      api.execute({ type: 'anonymize', targetId: 'target' }, confirmed),
    );
    http
      .expectOne(prefix + '/users/target/anonymization')
      .flush(null, { status: 409, statusText: 'Conflict' });
    await expect(result).rejects.toMatchObject({ status: 409 });
  });

  it('requests general and individual audit with their specific filters', async () => {
    const subject = '403701de-0f50-44e5-b9e6-57a86d686941';
    const filters = {
      page: 2,
      size: 50,
      from: '2026-11-01T05:00:00Z',
      to: '2026-12-01T04:59:59Z',
      types: 'suspendUser,reactivateUser',
      actorId: '9c3c46aa-08f1-433b-b9a6-a0cd7524c585',
      subjectUserId: subject,
    };
    const general = firstValueFrom(api.audit(filters));
    const a = http.expectOne((test) => test.url === prefix + '/audit');
    expect(a.request.params.keys().sort()).toEqual([
      'actorId',
      'from',
      'page',
      'size',
      'subjectUserId',
      'to',
      'types',
    ]);

    expect(a.request.params.getAll('types')).toEqual([
      'PLATFORM_USER_SUSPENDED',
      'PLATFORM_USER_REACTIVATED',
    ]);
    expect(a.request.params.get('size')).toBe('50');
    a.flush({
      page: 2,
      size: 50,
      totalPages: 6,
      totalElements: 278,
      items: [
        {
          id: 'event-id',
          type: 'PLATFORM_USER_SUSPENDED',
          source: 'iam',
          actorId: filters.actorId,
          actorRole: 'PLATFORM_ADMIN',
          subjectUserId: subject,
          subjectBuildingId: null,
          occurredAt: filters.from,
          reason,
          details: { previousState: 'ACTIVE' },
        },
      ],
    });
    expect(await general).toMatchObject({
      total: 278,
      hasNext: true,
      items: [{ action: 'suspendUser', reason, subjectUserId: subject }],
    });
    const timeline = firstValueFrom(api.audit({ ...filters, timelineUserId: subject }));
    const b = http.expectOne((test) => test.url === prefix + '/audit/users/' + subject);
    expect(b.request.params.keys().sort()).toEqual(['from', 'page', 'size', 'to', 'types']);
    b.flush({ items: [], page: 2, size: 50, totalElements: 0, totalPages: 0 });
    expect((await timeline).hasNext).toBe(false);
  });

  it('rejects invalid audit size and date order without a request', () => {
    const instant = '2026-11-01T05:00:00Z';
    expect(() => api.audit({ page: 0, size: 101 })).toThrow();
    expect(() => api.audit({ page: 0, from: instant, to: instant })).toThrow();
    http.expectNone((request) => request.url.startsWith(prefix + '/audit'));
  });

  it('sends the PDF using userId and multipart fields expected by IAM', async () => {
    const file = new File(['%PDF-1.7'], 'notice.pdf', { type: 'application/pdf' });
    const result = firstValueFrom(
      api.execute(
        {
          type: 'sendEmail',
          targetId: 'target',
          subject: 'Comunicado',
          body: 'Mensaje',
          attachment: file,
        },
        { reason },
      ),
    );
    const request = http.expectOne({ method: 'POST', url: prefix + '/communications/email' });
    expect(request.request.body.get('userId')).toBe('target');
    expect(request.request.body.get('subject')).toBe('Comunicado');
    expect(request.request.body.get('body')).toBe('Mensaje');
    expect(request.request.body.get('reason')).toBe(reason);
    expect(request.request.body.get('attachment').name).toBe(file.name);
    expect(request.request.headers.has('Content-Type')).toBe(false);
    request.flush(null, { status: 202, statusText: 'Accepted' });
    await result;
  });

  it('publishes only the selected template and dispatches a confirmed preview', async () => {
    const template = {
      template: 'DRILL_SCHEDULED' as const,
      params: { scheduledAt: '2026-12-07T12:00:00Z' },
    };
    const preview = {
      previewId: 'preview',
      text: 'Canonical server SMS',
      length: 20,
      recipients: 5,
      estimatedCostUsd: 0.3,
      expiresAt: '2026-12-06T15:00:00Z',
    };
    const quote = firstValueFrom(api.previewSms(template));
    const previewRequest = http.expectOne({
      method: 'POST',
      url: prefix + '/communications/sms/preview',
    });
    expect(previewRequest.request.body).toEqual(template);
    previewRequest.flush(preview);
    expect(await quote).toEqual(preview);

    const send = firstValueFrom(api.execute({ type: 'sendSms', previewId: 'preview' }, confirmed));
    const sendRequest = http.expectOne({ method: 'POST', url: prefix + '/communications/sms' });
    expect(sendRequest.request.body).toEqual({ previewId: 'preview', reason, confirm: true });
    sendRequest.flush(
      { campaignId: 'campaign', recipients: 5 },
      { status: 202, statusText: 'Accepted' },
    );
    expect(await send).toEqual({ campaignId: 'campaign', recipients: 5 });
  });
});
