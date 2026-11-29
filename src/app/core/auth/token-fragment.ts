export function tokenFromFragment(fragment: string | null): string | null {
  const params = new URLSearchParams(fragment?.replace(/^#/, '') ?? '');
  const values = params.getAll('token');
  const token = values[0];
  return values.length === 1 && token.length <= 512 && /^[^\s\u0000-\u001f]+$/.test(token)
    ? token
    : null;
}
