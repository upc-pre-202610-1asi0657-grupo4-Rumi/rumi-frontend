import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { Session } from '../../contexts/iam/domain/auth';
import { SessionStore } from './session-store';

const active: Session = {
  userId: 'user',
  email: 'user@example.test',
  role: 'RESIDENT',
  token: 'test-session',
  expiresAt: '2099-01-01T00:00:00.000Z',
  buildingIds: ['one'],
};

afterEach(() => {
  sessionStorage.removeItem('rumi.session');
});

describe(SessionStore.name, () => {
  it('keeps the active token in memory and restores it from sessionStorage', () => {
    const store = TestBed.inject(SessionStore);
    store.set(active);
    expect(store.current()).toEqual(active);
    expect(localStorage.getItem('rumi.session')).toBeNull();

    TestBed.resetTestingModule();
    const reloaded = TestBed.inject(SessionStore);
    expect(reloaded.current()).toEqual(active);
    reloaded.set(null);
    expect(sessionStorage.getItem('rumi.session')).toBeNull();
  });

  it('discards an expired session on reload', () => {
    sessionStorage.setItem('rumi.session', JSON.stringify({ ...active, expiresAt: '2000-01-01' }));
    expect(TestBed.inject(SessionStore).current()).toBeNull();
    expect(sessionStorage.getItem('rumi.session')).toBeNull();
  });
});
