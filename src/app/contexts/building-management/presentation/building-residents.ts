import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslatePipe } from '@ngx-translate/core';
import { errorKey } from '../../../core/http/error-copy';
import { actionState, loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { confirmDecision } from '../../../shared/presentation/decision-dialog';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { Notifications } from '../../../shared/presentation/notifications';
import { BuildingGateway, BuildingResidentRemoval } from '../application/building-gateway';
import { BuildingResident } from '../domain/building';

@Component({
  selector: 'rumi-building-residents',
  imports: [DataState, LimaTime, MatButtonModule, MatTooltipModule, TranslatePipe],
  template: `
    <section class="surface-card" aria-labelledby="building-residents-title">
      <h2 id="building-residents-title">{{ 'residents.title' | translate }}</h2>
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
      @if (data.state(); as current) {
        @if (current.status === 'ready') {
          @if (removal) {
            <span class="badge">{{ 'common.demoData' | translate }}</span>
          }
          @if (current.data.length) {
            <ul class="data-list">
              @for (resident of current.data; track resident.userId) {
                <li class="resident-row">
                  <div>
                    <strong>{{ resident.fullName }}</strong>
                    <p>{{ 'invites.occupancy.' + resident.occupancy | translate }}</p>
                    <p class="muted">
                      {{ 'residents.joined' | translate }}
                      <rumi-lima-time [value]="resident.joinedAt" />
                    </p>
                  </div>
                  <button
                    mat-stroked-button
                    disabledInteractive
                    type="button"
                    [disabled]="!removal || task.running()"
                    [matTooltip]="removal ? '' : ('common.comingSoon' | translate)"
                    (click)="remove(resident)"
                  >
                    {{ 'residents.remove' | translate }}
                  </button>
                </li>
              }
            </ul>
          } @else {
            <p class="muted">{{ 'residents.empty' | translate }}</p>
          }
        }
      }
      @if (task.failure()) {
        <p role="alert" class="inline-feedback">{{ task.failure() | translate }}</p>
      }
    </section>
  `,
  styles: `
    .resident-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.7rem 1rem;
    }
    .resident-row p {
      margin: 0.15rem 0 0;
      font-size: 0.9rem;
    }
  `,
})
export class BuildingResidents {
  readonly buildingId = input.required<string>();
  private readonly buildings = inject(BuildingGateway);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notices = inject(Notifications);
  protected readonly removal = inject(BuildingResidentRemoval, { optional: true });
  protected readonly task = actionState();
  protected readonly data = loadResource(
    this.buildingId,
    (id) => this.buildings.residents(id),
    (error) =>
      error instanceof HttpErrorResponse && [404, 405, 501].includes(error.status)
        ? 'residents.unavailable'
        : errorKey(error),
  );

  protected remove(resident: BuildingResident): void {
    const removal = this.removal;
    if (!removal || this.task.running()) return;
    const buildingId = this.buildingId();

    confirmDecision(this.dialog, {
      title: 'residents.remove',
      description: 'residents.confirmRemoval',
      descriptionParams: { name: resident.fullName },
      confirmLabel: 'residents.remove',
      needsReason: true,
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((reason) => {
        if (this.buildingId() !== buildingId) return;
        this.task.run(
          () => removal.removeResident(buildingId, resident.userId, reason),
          () => {
            this.notices.show('residents.removed');
            this.data.reload();
          },
        );
      });
  }
}
