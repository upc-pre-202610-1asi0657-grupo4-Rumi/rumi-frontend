import { describe, expect, it } from 'vitest';
import { tokenFromFragment } from './token-fragment';

describe('email token fragments', () => {
  it('reads the reset token without passing it as a query parameter', () => {
    const url = new URL('http://localhost:4200/reset-password#token=reset%2Btoken');
    expect(tokenFromFragment(url.hash)).toBe('reset+token');
    expect(url.searchParams.get('token')).toBeNull();
  });
});
