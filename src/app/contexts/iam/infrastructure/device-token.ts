export interface DeviceTokenDto {
  id: string;
  platform: 'ANDROID' | 'IOS' | 'WEB';
  registeredAt: string;
}

export function assembleWebDevice({ id, platform, registeredAt }: DeviceTokenDto): {
  id: string;
  registeredAt: string;
} {
  if (platform !== 'WEB' || !id || !Number.isFinite(Date.parse(registeredAt))) {
    throw new Error('Invalid web device response');
  }
  return { id, registeredAt };
}

export function pushAlertContext(data: Record<string, string> | undefined) {
  const alertId = data?.['alertId'];
  const buildingId = data?.['buildingId'];
  const severity = data?.['severity'];
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  if (
    !alertId ||
    !uuid.test(alertId) ||
    !buildingId ||
    !uuid.test(buildingId) ||
    (severity !== 'HIGH' && severity !== 'CRITICAL')
  )
    return null;
  return { alertId, buildingId, severity };
}
