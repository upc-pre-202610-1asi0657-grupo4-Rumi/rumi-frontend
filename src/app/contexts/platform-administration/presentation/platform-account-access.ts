import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { accountAccessActions, isPlatformId } from '../domain/platform-iam';
import { PlatformControl } from './platform-control';
import { PlatformOperations } from './platform-operations';

@Component({
  selector: 'rumi-platform-account-access',
  imports: [PlatformControl, TranslatePipe],
  template: `
    <section class="surface-card" aria-labelledby="account-access-title">
      <header class="platform-section-header">
        <div>
          <h2 id="account-access-title">{{ 'platform.liveAccess.title' | translate }}</h2>
          <p class="muted">{{ 'platform.liveAccess.description' | translate }}</p>
        </div>
      </header>
      <label class="platform-field" style="max-width: 30rem">
        <span>{{ 'platform.liveAccess.id' | translate }}</span>
        <input
          #account
          type="text"
          autocomplete="off"
          spellcheck="false"
          (input)="id.set(account.value.trim().toLowerCase())"
          [attr.aria-invalid]="id() && !valid() ? true : null"
          [attr.aria-describedby]="id() && !valid() ? 'account-id-error' : null"
        />
      </label>
      @if (id() && !valid()) {
        <p id="account-id-error" class="inline-feedback">
          {{ 'platform.invalidUuid' | translate }}
        </p>
      }
      <div class="row-actions">
        @for (action of actions; track action) {
          <rumi-platform-control
            [action]="action"
            [inactive]="!valid()"
            (invoke)="operations.writeAccountAccess(action, id())"
          />
        }
      </div>
    </section>
  `,
})
export class PlatformAccountAccess {
  protected readonly operations = inject(PlatformOperations);
  protected readonly actions = accountAccessActions;
  protected readonly id = signal('');
  protected readonly valid = computed(() => isPlatformId(this.id()));
}
