import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { tokenFromFragment } from '../../../core/auth/token-fragment';
import { InvitationFlow, invitationError } from './invitation-flow';

describe('building invitation flow', () => {
  it('reads a URL-encoded token from a fragment', () => {
    expect(tokenFromFragment('#token=abc%2Bdef%3D')).toBe('abc+def=');
  });

  it.each([
    null,
    '',
    'other=123',
    'token=',
    'token=one&token=two',
    'token=hello+world',
    'token=%00',
    'token=' + 'x'.repeat(513),
  ])('rejects an invalid fragment (%s)', (fragment) =>
    expect(tokenFromFragment(fragment)).toBeNull(),
  );

  it.each([
    [403, 'join.role'],
    [404, 'join.notFound'],
    [409, 'join.used'],
    [410, 'join.expired'],
  ])('translates a %i response without exposing the HTTP body', (status, key) => {
    expect(invitationError(new HttpErrorResponse({ status, error: 'internal response' }))).toBe(
      key,
    );
  });

  it('keeps a pending token in memory and associates completion with the resident', () => {
    const flow = new InvitationFlow();
    const membership = {
      buildingId: 'one',
      joinedAt: '2026-11-28T15:00:00Z',
      occupancy: 'TENANT',
    } as const;
    expect(flow.capture('token=one-time')).toBe(true);
    expect(flow.pending()).toBe('one-time');
    flow.complete('resident', membership);
    expect(flow.hasToken()).toBe(false);
    expect(flow.membershipFor('someone-else')).toBeNull();
    expect(flow.membershipFor('resident')).toEqual(membership);
    flow.clear();
    expect(flow.membershipFor('resident')).toBeNull();
  });
});
