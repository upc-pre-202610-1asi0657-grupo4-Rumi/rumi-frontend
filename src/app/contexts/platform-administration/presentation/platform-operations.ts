import { HttpErrorResponse } from '@angular/common/http';
import { computed, DestroyRef, inject, Injectable, Injector, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { catchError, filter, map, Observable, of, switchMap } from 'rxjs';
import { SessionStore } from '../../../core/auth/session-store';
import { errorKey } from '../../../core/http/error-copy';
import { actionState, loadResource } from '../../../core/http/resource';
import { PlatformGateway } from '../application/platform-gateway';
import {
  PlatformAction,
  PlatformCommand,
  PlatformSection,
  PlatformSnapshot,
  SmsCampaign,
} from '../domain/platform';
import { canWritePlatform, requiresConfirmation } from '../domain/platform-permissions';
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
  private readonly section = inject(ActivatedRoute).snapshot.data['section'] as PlatformSection;
  readonly demo = this.api.demo;
  readonly revision = signal(0);
  readonly campaign = signal<SmsCampaign | null>(null);
  readonly data = loadResource(this.actorId, () => this.api.snapshot(this.section));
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
      guidance?: string;
    } = {},
  ): void {
    const actorId = this.actorId();
    if (!actorId || !this.allowed(action) || this.busy()) return;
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
      .subscribe(({ values, reason }) => {
        const input = command(values);
        if (input.type !== action || actorId !== this.actorId() || !this.allowed(action)) return;
        const authorization =
          requiresConfirmation(action) && 'targetId' in input
            ? { reason, confirm: true as const, confirmTarget: input.targetId }
            : action === 'sendSms'
              ? { reason, confirm: true as const }
              : { reason };
        this.notice.set('');
        this.campaign.set(null);
        const communication = action === 'sendEmail' || action === 'sendSms';
        this.task.run(
          () =>
            this.api.execute(input, authorization).pipe(
              switchMap((campaign) => {
                const refresh: Observable<PlatformSnapshot | null> = communication
                  ? of(null)
                  : this.api.snapshot(this.section);
                return refresh.pipe(
                  catchError(() => of(null)),
                  map((snapshot) => ({ snapshot, campaign })),
                );
              }),
            ),
          ({ snapshot, campaign }) => {
            if (snapshot) this.updates.set({ actorId, snapshot });
            else if (!communication) {
              this.updates.set(null);
              this.data.reload();
            }
            if (campaign) this.campaign.set(campaign);
            this.revision.update((revision) => revision + 1);
            this.notice.set(this.demo ? 'platform.saved' : 'platform.savedApi');
          },
          (error) =>
            action === 'anonymize' && error instanceof HttpErrorResponse && error.status === 409
              ? 'platform.changeAdministratorFirst'
              : errorKey(error),
        );
      });
  }
}
