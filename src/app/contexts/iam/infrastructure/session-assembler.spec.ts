import { describe, expect, it } from 'vitest';
import { assembleSession, AuthenticationResponse } from './session-assembler';

function response(): AuthenticationResponse {
  return {
    userId: 'account',
    email: 'resident@example.test',
    role: 'RESIDENT',
    token: 'test-token',
    tokenType: 'Bearer',
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    buildingIds: ['building'],
  };
}

describe('assembleSession', () => {
  it('maps the gateway response to the session model', () => {
    const assembled = assembleSession(response());
    expect(assembled).toMatchObject({
      userId: 'account',
      role: 'RESIDENT',
      buildingIds: ['building'],
    });
    expect(assembled).not.toHaveProperty('tokenType');
  });

  it.each([{ role: 'OTHER' }, { tokenType: 'Other' }, { expiresAt: '2000-01-01' }])(
    'rejects malformed or expired authentication responses %o',
    (overrides) => expect(() => assembleSession({ ...response(), ...overrides })).toThrow(),
  );
});
