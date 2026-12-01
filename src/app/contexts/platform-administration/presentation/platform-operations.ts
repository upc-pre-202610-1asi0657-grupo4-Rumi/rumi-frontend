import { HttpErrorResponse } from '@angular/common/http';
import { computed, DestroyRef, inject, Injectable, Injector, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { catchError, filter, forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { SessionStore } from '../../../core/auth/session-store';
import { errorKey, hasProblemDetail } from '../../../core/http/error-copy';
import { actionState, loadResource } from '../../../core/http/resource';
import { platformIam, PlatformGateway } from '../application/platform-gateway';
import {
  emptyPlatformSnapshot,
  PlatformAction,
  PlatformCommand,
  PlatformSection,
  PlatformSnapshot,
  SmsCampaign,
} from '../domain/platform';
import { isIamAction } from '../domain/platform-iam';
import { platformSummary } from '../domain/platform-summary';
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
  readonly iam = inject(platformIam, { optional: true });
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly task = actionState();
  private readonly updates = signal<{ actorId: string; snapshot: PlatformSnapshot } | null>(null);
  private readonly session = inject(SessionStore).session;
  readonly role = computed(() => this.session()?.role);
  readonly actorId = computed(() => this.session()?.userId);
  private readonly section = inject(ActivatedRoute).snapshot.data['section'] as PlatformSection;
  readonly demo = !this.iam || ['buildings', 'subscriptions'].includes(this.section);
  readonly mixedOverview = !!this.iam && this.section === 'overview';
  readonly revision = signal(0);
  readonly campaign = signal<SmsCampaign | null>(null);
  readonly data = loadResource(this.actorId, () => this.loadSnapshot());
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
    if (this.iam && action === 'sendEmail') return this.role() === 'PLATFORM_ADMIN';
    return canWritePlatform(this.role(), action);
  }

  private loadSnapshot(): Observable<PlatformSnapshot> {
    const iam = this.iam;
    if (!iam) return this.api.snapshot(this.section);
    const empty = emptyPlatformSnapshot();
    switch (this.section) {
      case 'users':
      case 'communications':
        return of(empty);
      case 'support':
        if (this.role() !== 'PLATFORM_ADMIN') return of(empty);
        return iam.supportAccounts().pipe(map((users) => ({ ...empty, users })));
      case 'audit':
        return iam.directory({ page: 0, size: 20 }).pipe(
          map(({ items }) => ({ ...empty, users: items })),
          catchError(() => of(empty)),
        );
      case 'overview':
        return forkJoin({ mock: this.api.snapshot('overview'), users: iam.usersSummary() }).pipe(
          map(({ mock, users }) => ({
            ...mock,
            summary: { ...(mock.summary ?? platformSummary(mock)), users },
          })),
        );
      default:
        return this.api.snapshot(this.section);
    }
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
      onSuccess?: () => void;
    } = {},
  ): void {
    const live = !!this.iam && isIamAction(action);
    const api = live && this.iam ? this.iam : this.api;
    const actorId = this.actorId();
    if (!api || !actorId || !this.allowed(action) || this.busy()) return;
    const { onSuccess, ...dialogOptions } = options;
    const data: WriteDialogData = {
      title: 'platform.action.' + action,
      fields: options.fields ?? [],
      ...dialogOptions,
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
          (requiresConfirmation(action) || (live && action === 'changeRole')) &&
          (!live || action !== 'revokeSessions') &&
          'targetId' in input
            ? { reason, confirm: true as const, confirmTarget: input.targetId }
            : action === 'sendSms'
              ? { reason, confirm: true as const }
              : { reason };
        this.notice.set('');
        this.campaign.set(null);
        const refreshDemo = !live && action !== 'sendEmail' && action !== 'sendSms';
        this.task.run(
          () =>
            api.execute(input, authorization).pipe(
              switchMap((campaign) => {
                const refresh: Observable<PlatformSnapshot | null> = refreshDemo
                  ? this.api.snapshot(this.section)
                  : of(null);
                return refresh.pipe(
                  catchError(() => of(null)),
                  map((snapshot) => ({ snapshot, campaign })),
                );
              }),
            ),
          ({ snapshot, campaign }) => {
            if (snapshot) this.updates.set({ actorId, snapshot });
            else if (refreshDemo) {
              this.updates.set(null);
              this.data.reload();
            }
            if (live && this.section === 'support') this.data.reload();
            if (campaign) this.campaign.set(campaign);
            this.revision.update((revision) => revision + 1);
            this.notice.set(live ? 'platform.savedApi' : 'platform.saved');
            onSuccess?.();
          },
          (error) => {
            if (error instanceof HttpErrorResponse && error.status === 409) {
              if (
                action === 'anonymize' &&
                (!live ||
                  hasProblemDetail(
                    error,
                    'The user administers a building: change its administrator first',
                  ))
              )
                return 'platform.changeAdministratorFirst';
              if (action === 'createUser' || action === 'createSupport') return 'errors.emailInUse';
              if (
                action === 'suspendUser' &&
                live &&
                (options.target?.toLowerCase() === actorId.toLowerCase() ||
                  hasProblemDetail(error, 'A platform administrator cannot act on its own account'))
              )
                return 'platform.cannotSuspendSelf';
            }
            return errorKey(error);
          },
        );
      });
  }
}
