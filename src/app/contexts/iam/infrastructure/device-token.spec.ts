import { describe, expect, it } from 'vitest';
import { assembleWebDevice, pushAlertContext } from './device-token';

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

  it.each(['HIGH', 'CRITICAL'])('reads the building and alert for %s', (severity) => {
    const data = {
      alertId: '2d98d93f-dbb1-42e9-aaac-af2a7355f46a',
      buildingId: '8f109200-2d4c-42e9-aaac-af2a7355f46a',
      severity,
    };
    expect(pushAlertContext(data)).toEqual(data);
    expect(pushAlertContext({ ...data, alertId: 'https://example.test' })).toBeNull();
    expect(pushAlertContext({ ...data, buildingId: '' })).toBeNull();
    expect(pushAlertContext({ ...data, severity: 'LOW' })).toBeNull();
    expect(pushAlertContext(undefined)).toBeNull();
  });
});
