import { gatewayError } from '../../../core/http/gateway';

export function paymentReference(values: readonly string[]): string | null {
  if (!values.length) return null;
  const value = values[0].trim();
  if (values.length === 1 && (!value || value.toLowerCase() === 'null')) return null;
  if (values.length !== 1 || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) {
    throw gatewayError(422);
  }
  return value;
}
