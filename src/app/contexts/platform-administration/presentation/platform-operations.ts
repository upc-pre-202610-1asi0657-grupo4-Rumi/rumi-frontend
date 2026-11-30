import { computed, DestroyRef, inject, Injectable, Injector, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { filter, switchMap } from 'rxjs';
import { SessionStore } from '../../../core/auth/session-store';
import { actionState, loadResource } from '../../../core/http/resource';
import { PlatformGateway } from '../application/platform-gateway';
import { PlatformAction, PlatformCommand, PlatformSnapshot } from '../domain/platform';
import { canWritePlatform } from '../domain/platform-permissions';
import {
  PlatformWriteDialog,
  WriteDialogData,
  WriteDialogResult,
  WriteField,
} from './platform-write-dialog';

@Injectable()
export class PlatformOperations {
  private readonly api = inject(PlatformGateway);
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly task = actionState();
  private readonly updates = signal<{ actorId: string; snapshot: PlatformSnapshot } | null>(null);
  private readonly session = inject(SessionStore).session;
  readonly role = computed(() => this.session()?.role);
  readonly actorId = computed(() => this.session()?.userId);
  readonly available = this.api.available;
  readonly data = loadResource(this.actorId, () => this.api.snapshot());
  readonly snapshot = computed(() => {
    const state = this.data.state();
    const update = this.updates();
    if (update && update.actorId === this.actorId()) return update.snapshot;
    return state.status === 'ready' ? state.data : null;
  });
  readonly busy = this.task.running;
  readonly failure = this.task.failure;
  readonly notice = signal('');

  allowed(action: PlatformAction): boolean {
    return canWritePlatform(this.role(), action);
  }

  write(
    action: PlatformAction,
    command: (values: Record<string, string>) => PlatformCommand,
    options: {
      target?: string;
      fields?: WriteField[];
      confirmation?: string;
      preview?: string;
    } = {},
  ): void {
    const actorId = this.actorId();
    if (!actorId || !this.available || !this.allowed(action) || this.busy()) return;
    const data: WriteDialogData = {
      title: 'platform.action.' + action,
      fields: options.fields ?? [],
      ...options,
    };
    this.dialog
      .open<PlatformWriteDialog, WriteDialogData, WriteDialogResult>(PlatformWriteDialog, {
        data,
        injector: this.injector,
        width: '34rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(
        filter((result): result is WriteDialogResult => result !== undefined),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ values, ...authorization }) => {
        const input = command(values);
        if (input.type !== action || actorId !== this.actorId() || !this.allowed(action)) return;
        this.notice.set('');
        this.task.run(
          () => this.api.execute(input, authorization).pipe(switchMap(() => this.api.snapshot())),
          (snapshot) => {
            if (snapshot) this.updates.set({ actorId, snapshot });
            this.notice.set('platform.saved');
          },
        );
      });
  }
}
