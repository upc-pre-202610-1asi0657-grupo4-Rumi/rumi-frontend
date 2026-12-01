import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { EmptyState } from '../../shared/presentation/empty-state';
import { LanguageSwitch } from '../../shared/presentation/language-switch';

@Component({
  selector: 'rumi-status-page',
  imports: [EmptyState, LanguageSwitch, MatButtonModule, RouterLink, TranslatePipe],
  host: { class: 'status-page' },
  template: `
    <header class="public-topbar">
      <a routerLink="/" class="wordmark">
        <img
          src="assets/brand/rumi-logo.png"
          width="2508"
          height="627"
          [alt]="'common.appName' | translate"
        />
      </a>
      <rumi-language-switch />
    </header>
    <main class="status-content" id="main-content" tabindex="-1">
      <rumi-empty-state
        [titleKey]="'status.' + status + '.title'"
        [descriptionKey]="'status.' + status + '.description'"
        [isPageTitle]="true"
      >
        @if (status === 'offline') {
          <button mat-flat-button type="button" (click)="retry()">
            {{ 'common.retry' | translate }}
          </button>
        } @else {
          <a mat-flat-button routerLink="/">{{ 'common.backHome' | translate }}</a>
        }
      </rumi-empty-state>
    </main>
  `,
})
export class StatusPage {
  protected readonly status = inject(ActivatedRoute).snapshot.data['status'] as string;

  protected retry(): void {
    if (navigator.onLine) location.replace('/');
    else location.reload();
  }
}
