import { Component, computed, inject, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslatePipe } from '@ngx-translate/core';
import { PlatformAction } from '../domain/platform';
import { PlatformOperations } from './platform-operations';

@Component({
  selector: 'rumi-platform-control',
  imports: [MatButtonModule, MatTooltipModule, TranslatePipe],
  template: `
    <span
      class="control"
      [matTooltip]="locked() ? ('platform.adminRequired' | translate) : ''"
      [attr.tabindex]="locked() ? 0 : null"
      [attr.aria-label]="
        locked() ? (labelKey() | translate) + '. ' + ('platform.adminRequired' | translate) : null
      "
    >
      <button
        mat-stroked-button
        type="button"
        [disabled]="locked() || inactive() || operations.busy()"
        (click)="invoke.emit()"
      >
        {{ labelKey() | translate }}
      </button>
    </span>
  `,
  styles: [
    '.control { display: inline-flex; max-width: 100%; }',
    '.control[tabindex] > button:disabled { pointer-events: none; }',
  ],
})
export class PlatformControl {
  protected readonly operations = inject(PlatformOperations);
  readonly action = input.required<PlatformAction>();
  readonly label = input('');
  readonly inactive = input(false);
  readonly invoke = output();
  protected readonly locked = computed(() => !this.operations.allowed(this.action()));
  protected readonly labelKey = computed(() => this.label() || 'platform.action.' + this.action());
}
