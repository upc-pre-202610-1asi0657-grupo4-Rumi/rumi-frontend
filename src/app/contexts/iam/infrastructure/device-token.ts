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

export function pushAlertId(data: Record<string, string> | undefined): string | null {
  const id = data?.['alertId'];
  return id && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id) ? id : null;
}
