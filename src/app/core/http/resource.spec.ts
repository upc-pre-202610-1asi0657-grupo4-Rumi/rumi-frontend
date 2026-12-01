import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { actionState } from './resource';

describe('operation state', () => {
  it('rejects duplicate submissions while a request is running and allows a later retry', () => {
    const state = TestBed.runInInjectionContext(actionState);
    const response = new Subject<number>();
    const request = vi.fn(() => response);
    const success = vi.fn();
    state.run(request, success);
    state.run(request, success);
    expect(state.running()).toBe(true);
    expect(request).toHaveBeenCalledTimes(1);
    response.next(42);
    response.complete();
    expect(success).toHaveBeenCalledExactlyOnceWith(42);
    expect(state.running()).toBe(false);
    state.run(request, success);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('clears the busy state and uses a translated error key', () => {
    const state = TestBed.runInInjectionContext(actionState);
    const success = vi.fn();
    state.run(
      () => throwError(() => new HttpErrorResponse({ status: 404 })),
      success,
      () => 'join.notFound',
    );
    expect(state.running()).toBe(false);
    expect(state.failure()).toBe('join.notFound');
    expect(success).not.toHaveBeenCalled();
  });
});
