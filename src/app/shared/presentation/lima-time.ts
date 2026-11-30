import { DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Languages } from '../../core/i18n/language';

@Component({
  selector: 'rumi-lima-time',
  imports: [DatePipe, TranslatePipe],
  template: `<time [attr.datetime]="value()"
    >{{ value() | date: 'dd/MM/yyyy HH:mm' : '-0500' : languages.locale() }}
    <span>{{ 'common.limaTime' | translate }}</span></time
  >`,
})
export class LimaTime {
  readonly value = input.required<string>();
  protected readonly languages = inject(Languages);
}
