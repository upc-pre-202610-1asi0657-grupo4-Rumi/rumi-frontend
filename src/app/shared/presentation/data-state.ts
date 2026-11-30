import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';
import { LoadState } from '../../core/http/resource';

@Component({
  selector: 'rumi-data-state',
  imports: [MatButtonModule, TranslatePipe],
  template: `
    @if (state().status === 'loading') {
      <div class="loading-card surface-card" role="status">
        <span class="sr-only">{{ 'common.loading' | translate }}</span>
        <div class="skeleton" aria-hidden="true"></div>
        <div class="skeleton" aria-hidden="true"></div>
        <div class="skeleton" aria-hidden="true"></div>
      </div>
    }
    @if (state(); as current) {
      @if (current.status === 'error') {
        <div class="surface-card">
          <p role="alert">{{ current.key | translate: current.params }}</p>
          <button mat-stroked-button type="button" (click)="retry.emit()">
            {{ 'common.retry' | translate }}
          </button>
        </div>
      }
    }
  `,
})
export class DataState {
  readonly state = input.required<LoadState<unknown>>();
  readonly retry = output<void>();
}
