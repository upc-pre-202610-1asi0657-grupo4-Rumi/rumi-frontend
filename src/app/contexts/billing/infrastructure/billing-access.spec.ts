import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RecentBuildingRegistration } from '../../building-management/application/recent-building-registration';
import { AuthFacade } from '../../iam/application/auth-facade';
import { BillingAccess } from './billing-access';

const missing = new HttpErrorResponse({ status: 404 });
const rejected = () => throwError(() => missing);

beforeEach(() =>
  TestBed.configureTestingModule({
    providers: [
      {
        provide: AuthFacade,
        useValue: {
          reissueToken: vi.fn(() => of({ role: 'ADMINISTRATOR', buildingIds: ['fresh'] })),
        },
      },
    ],
  }),
);

describe('billing membership recovery', () => {
  it('reissues once and retries only for the newly registered building', async () => {
    TestBed.inject(RecentBuildingRegistration).remember('fresh');
    const send = vi.fn().mockImplementationOnce(rejected).mockReturnValueOnce(of('linked'));
    const billing = TestBed.inject(BillingAccess);
    expect(await firstValueFrom(billing.request('fresh', send))).toBe('linked');
    expect(send).toHaveBeenCalledTimes(2);
    await expect(firstValueFrom(billing.request('fresh', rejected))).rejects.toBe(missing);
    expect(TestBed.inject(AuthFacade).reissueToken).toHaveBeenCalledTimes(1);
  });

  it('preserves an unrelated 404 without refreshing the session', async () => {
    TestBed.inject(RecentBuildingRegistration).remember('fresh');
    await expect(
      firstValueFrom(TestBed.inject(BillingAccess).request('other', rejected)),
    ).rejects.toBe(missing);
    expect(TestBed.inject(AuthFacade).reissueToken).not.toHaveBeenCalled();
  });
});
