import { expect, it } from 'vitest';
import { planDestination, planFromParam } from './plan-onboarding';

it('keeps only known plans and directs administrators to setup or billing', () => {
  expect(planFromParam('ANNUAL')).toBe('ANNUAL');
  expect(planFromParam('monthly')).toBeNull();
  expect(planFromParam('FREE')).toBeNull();
  expect(planDestination({ role: 'ADMINISTRATOR', buildingIds: [] }, 'MONTHLY')).toEqual([
    '/building',
    'new',
  ]);
  expect(planDestination({ role: 'ADMINISTRATOR', buildingIds: ['one', 'two'] }, 'ANNUAL')).toEqual(
    ['/building', 'one', 'billing'],
  );
  expect(planDestination({ role: 'RESIDENT', buildingIds: ['one'] }, 'ANNUAL')).toBeNull();
});
