import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Languages } from '../../core/i18n/language';

@Component({
  selector: 'rumi-language-switch',
  imports: [TranslatePipe],
  template: `
    <div role="group" class="language-switch" [attr.aria-label]="'common.language' | translate">
      <button
        type="button"
        lang="es"
        [attr.aria-pressed]="language.current() === 'es'"
        [attr.aria-label]="('common.es' | translate) + ' · ' + ('common.spanish' | translate)"
        (click)="language.use('es')"
      >
        {{ 'common.es' | translate }}
      </button>
      <button
        type="button"
        lang="en"
        [attr.aria-pressed]="language.current() === 'en'"
        [attr.aria-label]="('common.en' | translate) + ' · ' + ('common.english' | translate)"
        (click)="language.use('en')"
      >
        {{ 'common.en' | translate }}
      </button>
    </div>
  `,
})
export class LanguageSwitch {
  protected readonly language = inject(Languages);
}
