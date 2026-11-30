const limaOffset = 5 * 3_600_000;

export function limaDateTime(value: number): string {
  return new Date(value - limaOffset).toISOString().slice(0, 16);
}

export function fromLimaDateTime(value: string): string {
  return new Date(value + ':00-05:00').toISOString();
}
