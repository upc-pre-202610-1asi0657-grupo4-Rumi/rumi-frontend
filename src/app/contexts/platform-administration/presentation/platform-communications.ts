import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { map, of, switchMap, timer } from 'rxjs';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Languages } from '../../../core/i18n/language';
import { actionState, loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { PlatformGateway } from '../application/platform-gateway';
import { pdfError, smsLimit } from '../domain/communications';
import { SmsPreview, smsTemplates, SmsTemplateRequest } from '../domain/platform';
import { fromLimaDateTime, limaDateTime } from './platform-dates';
import { PlatformControl } from './platform-control';
import { searchText } from './platform-directory';
import { PlatformOperations } from './platform-operations';

@Component({
  selector: 'rumi-platform-communications',
  imports: [
    CurrencyPipe,
    DataState,
    LimaTime,
    MatButtonModule,
    PlatformControl,
    ReactiveFormsModule,
    TranslatePipe,
  ],
  templateUrl: './platform-communications.html',
})
export class PlatformCommunications {
  protected readonly operations = inject(PlatformOperations);
  protected readonly locale = inject(Languages).locale;
  private readonly translate = inject(TranslateService);
  private readonly api = inject(PlatformGateway);
  protected readonly previewRequest = actionState();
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
  private readonly recipientQuery = computed(() =>
    this.operations.iam && this.mode() === 'email' && this.operations.allowed('sendEmail')
      ? this.emailQuery().trim()
      : null,
  );
  protected readonly recipientLookup = loadResource(this.recipientQuery, (q) => {
    const iam = this.operations.iam;
    if (q === null || !iam) return of([]);
    return timer(250).pipe(
      switchMap(() => iam.directory({ q, status: 'ACTIVE', page: 0, size: 20 })),
      map(({ items }) => items),
    );
  });
  protected readonly recipients = computed(() => {
    if (this.operations.iam) {
      const lookup = this.recipientLookup.state();
      return lookup.status === 'ready' ? lookup.data : [];
    }
    const search = searchText(this.emailQuery());
    return (this.operations.snapshot()?.users ?? []).filter(
      (user) => user.email && searchText(user.name + ' ' + user.email).includes(search),
    );
  });
  protected readonly templates = smsTemplates;
  protected readonly template = signal<SmsTemplateRequest['template']>('LATEST_EARTHQUAKE');
  protected readonly drillAt = signal('');
  protected readonly quote = signal<SmsPreview | null>(null);
  protected readonly smsLimit = smsLimit;
  private readonly now = toSignal(timer(0, 1000).pipe(map(() => Date.now())), {
    initialValue: Date.now(),
  });
  protected readonly minimumDrill = computed(() => limaDateTime(this.now() + 60_000));
  protected readonly quoteExpired = computed(
    () => Date.parse(this.quote()?.expiresAt ?? '') <= this.now(),
  );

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
      {
        target: this.emailRecipient(),
        preview: subject.trim(),
        onSuccess: () => this.emailPreview.set(false),
      },
    );
  }

  protected changeTemplate(template: string): void {
    const selected = smsTemplates.find((item) => item === template);
    if (!selected) return;
    this.template.set(selected);
    this.quote.set(null);
  }

  protected changeDrill(value: string): void {
    this.drillAt.set(value);
    this.quote.set(null);
  }

  protected reviewSms(): void {
    if (!this.operations.allowed('sendSms') || this.previewRequest.running()) return;
    if (
      this.template() === 'DRILL_SCHEDULED' &&
      (!this.drillAt() || this.drillAt() < this.minimumDrill())
    )
      return;
    const template = this.template();
    const drillAt = this.drillAt();
    const request: SmsTemplateRequest =
      template === 'DRILL_SCHEDULED'
        ? { template, params: { scheduledAt: fromLimaDateTime(drillAt) } }
        : { template };
    this.quote.set(null);
    this.operations.campaign.set(null);
    this.previewRequest.run(
      () => (this.operations.iam ?? this.api).previewSms(request),
      (quote) => {
        if (template === this.template() && drillAt === this.drillAt()) this.quote.set(quote);
      },
    );
  }

  protected sendSms(): void {
    const quote = this.quote();
    if (!quote || this.quoteExpired() || !quote.recipients || this.operations.campaign()) return;
    this.operations.write('sendSms', () => ({ type: 'sendSms', previewId: quote.previewId }), {
      target: this.translate.instant('platform.sms.confirmRecipients', { total: quote.recipients }),
      preview: quote.text,
    });
  }
}
