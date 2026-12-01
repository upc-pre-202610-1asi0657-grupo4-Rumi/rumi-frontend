import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Role } from '../contexts/iam/domain/auth';
import { EmptyState } from '../shared/presentation/empty-state';
import { roleLabels } from './role-labels';

@Component({
  selector: 'rumi-role-home',
  imports: [EmptyState, MatButtonModule, RouterLink, TranslatePipe],
  template: `
    <p class="section-label">{{ 'roles.' + roleLabel + '.name' | translate }}</p>
    <h1>{{ 'roles.' + roleLabel + '.title' | translate }}</h1>
    <rumi-empty-state
      [titleKey]="'roles.' + roleLabel + '.emptyTitle'"
      [descriptionKey]="'roles.' + roleLabel + '.emptyDescription'"
    >
      @if (role === 'ADMINISTRATOR') {
        <a mat-flat-button routerLink="/building/new">{{ 'roles.building.action' | translate }}</a>
      } @else {
        <a mat-flat-button routerLink="/invitation">{{ 'roles.resident.action' | translate }}</a>
      }
    </rumi-empty-state>
  `,
  host: { class: 'role-home' },
})
export class RoleHome {
  protected readonly role = inject(ActivatedRoute).parent?.snapshot.data['role'] as Role;
  protected readonly roleLabel = roleLabels[this.role];
}
