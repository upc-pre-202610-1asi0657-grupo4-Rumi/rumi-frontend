import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'rumi-empty-state',
  imports: [TranslatePipe],
  template: `
    <div class="state-card">
      <svg class="state-icon" viewBox="0 0 48 48" aria-hidden="true">
        <rect x="1" y="1" width="46" height="46" rx="13" fill="var(--tint)" />
        <path
          d="M15 35h18M18 35V16l11-3v22m-7-15h1m3-1h1m-5 5h1m3-1h1m-5 5h1m3-1h1"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <div>
        @if (isPageTitle()) {
          <h1>{{ titleKey() | translate }}</h1>
        } @else {
          <h2>{{ titleKey() | translate }}</h2>
        }
        <p>{{ descriptionKey() | translate }}</p>
      </div>
      <ng-content />
    </div>
  `,
})
export class EmptyState {
  readonly titleKey = input.required<string>();
  readonly descriptionKey = input.required<string>();
  readonly isPageTitle = input(false);
}
