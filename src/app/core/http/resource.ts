import { DestroyRef, Signal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Observable, catchError, defer, finalize, map, of, startWith, switchMap } from 'rxjs';
import { errorKey, retryAfterSeconds } from './error-copy';

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; key: string; params?: Record<string, number> };

export function loadResource<P, T>(
  source: Signal<P>,
  load: (value: P) => Observable<T>,
  message = errorKey,
) {
  const revision = signal(0);
  const request = computed(() => [source(), revision()] as const);
  const pending: LoadState<T> = { status: 'loading' };
  const state = toSignal(
    toObservable(request).pipe(
      switchMap(([value]) =>
        defer(() => load(value)).pipe(
          map((data): LoadState<T> => ({ status: 'ready', data })),
          catchError((error: unknown) => {
            const seconds = retryAfterSeconds(error);
            return of<LoadState<T>>(
              seconds === null
                ? { status: 'error', key: message(error) }
                : { status: 'error', key: 'errors.retryAfter', params: { seconds } },
            );
          }),
          startWith(pending),
        ),
      ),
    ),
    { initialValue: pending },
  );
  return { state, reload: () => revision.update((value) => value + 1) };
}

export function actionState() {
  const destroyRef = inject(DestroyRef);
  const running = signal(false);
  const failure = signal('');
  return {
    running: running.asReadonly(),
    failure: failure.asReadonly(),
    run<T>(request: () => Observable<T>, success: (result: T) => void, message = errorKey): void {
      if (running()) return;
      running.set(true);
      failure.set('');
      defer(request)
        .pipe(
          takeUntilDestroyed(destroyRef),
          finalize(() => running.set(false)),
        )
        .subscribe({ next: success, error: (error: unknown) => failure.set(message(error)) });
    },
  };
}
