import { firstValueFrom, of } from 'rxjs';
import { expect, it, vi } from 'vitest';
import { Session } from '../../iam/domain/auth';
import { refreshMembership } from './membership-refresh';

it('reissues the JWT with one second between attempts until the building is present', async () => {
  vi.useFakeTimers();
  try {
    const initial: Session = {
      userId: 'user',
      email: 'resident@example.test',
      role: 'RESIDENT',
      expiresAt: '2099-01-01T00:00:00Z',
      token: 'old',
      buildingIds: [],
    };
    const ready = { ...initial, token: 'fresh', buildingIds: ['new-building'] };
    const reissueToken = vi
      .fn()
      .mockReturnValueOnce(of(initial))
      .mockReturnValueOnce(of(initial))
      .mockReturnValueOnce(of(ready));
    const linked = firstValueFrom(refreshMembership({ reissueToken }, 'new-building'));
    expect(reissueToken).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(reissueToken).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await linked).toEqual(ready);
    expect(reissueToken).toHaveBeenCalledTimes(3);
  } finally {
    vi.useRealTimers();
  }
});
