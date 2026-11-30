import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Languages } from '../../../core/i18n/language';
import { actionState } from '../../../core/http/resource';
import { SeismicGateway } from '../../seismic/application/seismic-gateway';
import {
  buildDemoSms,
  gsm7Length,
  pdfError,
  smsDemoUnitCost,
  smsLimit,
} from '../domain/communications';
import { smsAudience } from '../domain/platform';
import { PlatformControl } from './platform-control';
import { searchText } from './platform-directory';
import { PlatformOperations } from './platform-operations';

@Component({
  selector: 'rumi-platform-communications',
  imports: [CurrencyPipe, MatButtonModule, PlatformControl, ReactiveFormsModule, TranslatePipe],
  templateUrl: './platform-communications.html',
})
export class PlatformCommunications {
  protected readonly operations = inject(PlatformOperations);
  protected readonly locale = inject(Languages).locale;
  private readonly translate = inject(TranslateService);
  private readonly seismic = inject(SeismicGateway);
  protected readonly latest = actionState();
  protected readonly mode = signal<'email' | 'sms'>('email');
  protected readonly emailQuery = signal('');
  protected readonly attachment = signal<File | null>(null);
  protected readonly fileError = signal('');
  protected readonly fileChecking = signal(false);
  protected readonly emailPreview = signal(false);
  private fileSelection = 0;
  protected readonly email = inject(FormBuilder).nonNullable.group({
    recipient: ['', Validators.required],
    subject: ['', [Validators.required, Validators.maxLength(150)]],
    body: ['', [Validators.required, Validators.maxLength(5000)]],
  });
  protected readonly recipients = computed(() => {
    const search = searchText(this.emailQuery());
    return (this.operations.snapshot()?.users ?? []).filter(
      (user) => user.email && searchText(user.name + ' ' + user.email).includes(search),
    );
  });
  protected readonly sms = signal('');
  protected readonly smsFeedback = signal('');
  protected readonly smsPreview = signal(false);
  protected readonly smsText = computed(() => buildDemoSms(this.sms()));
  protected readonly smsLength = computed(() => gsm7Length(this.smsText()) ?? 0);
  protected readonly smsLimit = smsLimit;
  protected readonly audience = computed(() => {
    const state = this.operations.snapshot();
    return state ? smsAudience(state).length : 0;
  });
  protected readonly estimate = computed(() => this.audience() * smsDemoUnitCost);

  constructor() {
    this.email.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.emailPreview.set(false));
  }

  protected setEmailQuery(query: string): void {
    this.emailQuery.set(query);
    this.email.controls.recipient.setValue('');
  }

  protected async chooseAttachment(input: HTMLInputElement): Promise<void> {
    this.emailPreview.set(false);
    this.attachment.set(null);
    this.fileError.set('');
    const selected = ++this.fileSelection;
    const file = input.files?.[0];
    this.fileChecking.set(Boolean(file));
    if (!file) return;
    const error = await pdfError(file).catch(() => 'type');
    if (selected !== this.fileSelection) return;
    this.fileChecking.set(false);
    if (error) {
      this.fileError.set('platform.pdf.' + error);
      input.value = '';
      return;
    }
    this.attachment.set(file);
  }

  protected removeAttachment(input: HTMLInputElement): void {
    input.value = '';
    void this.chooseAttachment(input);
  }

  protected emailRecipient(): string {
    const id = this.email.controls.recipient.value;
    return this.recipients().find((user) => user.id === id)?.email ?? '';
  }

  protected reviewEmail(): void {
    const { subject, body } = this.email.getRawValue();
    if (
      this.email.invalid ||
      !this.emailRecipient() ||
      !subject.trim() ||
      !body.trim() ||
      this.fileChecking() ||
      this.fileError()
    ) {
      this.email.markAllAsTouched();
      return;
    }
    this.emailPreview.set(true);
  }

  protected sendEmail(): void {
    if (!this.emailPreview()) return;
    const { recipient, subject, body } = this.email.getRawValue();
    const attachment = this.attachment();
    this.operations.write(
      'sendEmail',
      () => ({
        type: 'sendEmail',
        targetId: recipient,
        subject: subject.trim(),
        body: body.trim(),
        attachment,
      }),
      { target: this.emailRecipient(), preview: subject.trim() },
    );
  }

  protected editSms(input: HTMLTextAreaElement): void {
    if (!this.setSms(input.value)) input.value = this.sms();
  }

  protected latestTemplate(): void {
    this.smsFeedback.set('');
    this.latest.run(
      () => this.seismic.latest(),
      (event) => {
        if (!event) {
          this.smsFeedback.set('platform.sms.noEvent');
          return;
        }
        const date = new DatePipe('en-US').transform(event.occurredAt, 'dd/MM HH:mm', '-0500');
        const location = (event.department ?? event.region ?? 'Peru')
          .normalize('NFD')
          .replace(/\p{M}/gu, '')
          .replace(/[^A-Za-z0-9 ,.-]/g, '')
          .slice(0, 48);
        const text = this.translate.instant('platform.sms.eventText', {
          date,
          magnitude: event.magnitude,
          location,
        });
        this.setSms(text);
      },
    );
  }

  protected reviewSms(): void {
    if (this.operations.allowed('sendSms') && this.sms().trim() && this.audience())
      this.smsPreview.set(true);
  }

  protected sendSms(): void {
    if (!this.smsPreview() || !this.sms().trim() || !this.audience()) return;
    const body = this.sms();
    const summary = this.translate.instant('platform.sms.confirmRecipients', {
      total: this.audience(),
    });
    this.operations.write('sendSms', () => ({ type: 'sendSms', body }), {
      target: summary,
      preview: this.smsText(),
    });
  }

  private setSms(text: string): boolean {
    this.smsPreview.set(false);
    const size = gsm7Length(buildDemoSms(text));
    if (gsm7Length(text) === null || size === null || size > smsLimit) {
      this.smsFeedback.set(
        size !== null && size > smsLimit ? 'platform.sms.tooLong' : 'platform.sms.characters',
      );
      return false;
    }
    this.smsFeedback.set('');
    this.sms.set(text);
    return true;
  }
}
