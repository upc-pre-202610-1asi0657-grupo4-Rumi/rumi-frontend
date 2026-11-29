import { describe, expect, it } from 'vitest';
import { assembleWebDevice, pushAlertId } from './device-token';

describe('push notification contract', () => {
  it('maps the Web device response schema published by IAM', () => {
    const response = {
      id: '2d98d93f-dbb1-42e9-aaac-af2a7355f46a',
      platform: 'WEB',
      registeredAt: '2026-11-28T15:00:00Z',
    } as const;
    expect(assembleWebDevice(response)).toEqual({
      id: response.id,
      registeredAt: response.registeredAt,
    });
    expect(() => assembleWebDevice({ ...response, platform: 'ANDROID' })).toThrow();
  });

  it('only opens a local alert with a well-formed identifier', () => {
    expect(pushAlertId({ alertId: '2d98d93f-dbb1-42e9-aaac-af2a7355f46a' })).toBe(
      '2d98d93f-dbb1-42e9-aaac-af2a7355f46a',
    );
    expect(pushAlertId({ alertId: 'https://example.test' })).toBeNull();
    expect(pushAlertId(undefined)).toBeNull();
  });
});
