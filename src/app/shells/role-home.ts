import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';
import { Role } from '../contexts/iam/domain/auth';
import { DemoAccess } from '../core/auth/demo-access';
import { EmptyState } from '../shared/presentation/empty-state';
import { Notifications } from '../shared/presentation/notifications';
import { roleLabels } from './role-labels';

@Component({
  selector: 'rumi-role-home',
  imports: [EmptyState, MatButtonModule, RouterLink, TranslatePipe],
  template: `
    <p class="section-label">{{ 'roles.' + roleLabel + '.name' | translate }}</p>
    <h1>{{ 'roles.' + roleLabel + '.title' | translate }}</h1>
    @if (buildingId()) {
      <p class="building-context">{{ buildingName() || ('roles.selectedBuilding' | translate) }}</p>
    }
    <rumi-empty-state
      [titleKey]="'roles.' + roleLabel + '.' + (buildingId() ? 'readyTitle' : 'emptyTitle')"
      [descriptionKey]="
        'roles.' + roleLabel + '.' + (buildingId() ? 'readyDescription' : 'emptyDescription')
      "
    >
      @if (!buildingId() && role === 'ADMINISTRATOR') {
        <button mat-flat-button type="button" (click)="showSetupNotice()">
          {{ 'roles.building.action' | translate }}
        </button>
      }
      @if (!buildingId() && role === 'RESIDENT') {
        <a mat-flat-button routerLink="/invitation">{{ 'roles.resident.action' | translate }}</a>
      }
    </rumi-empty-state>
  `,
  host: { class: 'role-home' },
})
export class RoleHome {
  private readonly route = inject(ActivatedRoute);
  private readonly demos = inject(DemoAccess, { optional: true });
  private readonly notifications = inject(Notifications);
  protected readonly role = this.route.parent?.snapshot.data['role'] as Role;
  protected readonly roleLabel = roleLabels[this.role];
  protected readonly buildingId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('buildingId'))),
  );
  protected readonly buildingName = computed(() =>
    this.demos?.buildingName(this.buildingId() ?? ''),
  );

  protected showSetupNotice(): void {
    this.notifications.show('roles.building.setupPending');
  }
}
