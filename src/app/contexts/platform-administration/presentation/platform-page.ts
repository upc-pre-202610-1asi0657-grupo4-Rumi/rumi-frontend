import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DataState } from '../../../shared/presentation/data-state';
import { PlatformAudit } from './platform-audit';
import { PlatformCommunications } from './platform-communications';
import { PlatformDirectory } from './platform-directory';
import { PlatformOperations } from './platform-operations';
import { PlatformOverview } from './platform-overview';
import { PlatformRecords } from './platform-records';

@Component({
  selector: 'rumi-platform-page',
  imports: [
    DataState,
    PlatformAudit,
    PlatformCommunications,
    PlatformDirectory,
    PlatformOverview,
    PlatformRecords,
    TranslatePipe,
  ],
  providers: [PlatformOperations],
  template: `
    <section class="portal-page platform-page">
      <header class="portal-heading platform-heading">
        <div class="platform-heading-body">
          <p class="section-label">{{ 'roles.platform.name' | translate }}</p>
          <h1>{{ 'platform.' + section | translate }}</h1>
          <p class="muted">{{ 'platform.description.' + section | translate }}</p>
        </div>
        <div class="platform-badges">
          @if (roleKey(); as role) {
            <span class="badge">{{ role | translate }}</span>
          }
          @if (operations.available) {
            <span class="platform-tag">{{ 'common.demoData' | translate }}</span>
          }
        </div>
      </header>
      @if (!operations.available) {
        <article class="surface-card">
          <p>{{ 'platform.unavailable' | translate }}</p>
        </article>
      } @else {
        <rumi-data-state [state]="operations.data.state()" (retry)="operations.data.reload()" />
        @if (operations.notice()) {
          <p class="status-note" role="status">{{ operations.notice() | translate }}</p>
        }
        @if (operations.failure()) {
          <p class="inline-feedback" role="alert">{{ operations.failure() | translate }}</p>
        }
        @if (operations.snapshot()) {
          @switch (section) {
            @case ('overview') {
              <rumi-platform-overview />
            }
            @case ('users') {
              <rumi-platform-directory />
            }
            @case ('audit') {
              <rumi-platform-audit />
            }
            @case ('communications') {
              <rumi-platform-communications />
            }
            @case ('subscriptions') {
              <rumi-platform-records section="subscriptions" />
            }
            @case ('buildings') {
              <rumi-platform-records section="buildings" />
            }
            @case ('support') {
              <rumi-platform-records section="support" />
            }
          }
        }
      }
    </section>
  `,
})
export class PlatformPage {
  protected readonly section = inject(ActivatedRoute).snapshot.data['section'] as string;
  protected readonly operations = inject(PlatformOperations);
  protected readonly roleKey = computed(() => {
    const role = this.operations.role();
    return role ? 'platform.role.' + role : '';
  });
}
