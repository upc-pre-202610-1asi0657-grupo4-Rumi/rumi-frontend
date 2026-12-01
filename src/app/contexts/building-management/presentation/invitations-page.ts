import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { TranslatePipe } from '@ngx-translate/core';
import { routeBuildingId } from '../../../core/http/building-route';
import { actionState, loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { Notifications } from '../../../shared/presentation/notifications';
import { BuildingGateway } from '../application/building-gateway';
import { BuildingResidents } from './building-residents';
import { Occupancy } from '../domain/building';

interface ShareableInvitation {
  url: string;
  expiresAt: string;
}

@Component({
  selector: 'rumi-invitations-page',
  imports: [
    BuildingResidents,
    DataState,
    LimaTime,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    ReactiveFormsModule,
    TranslatePipe,
  ],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <h1>{{ 'invites.title' | translate }}</h1>
        <p>{{ 'invites.description' | translate }}</p>
      </header>
      <rumi-building-residents [buildingId]="id()" />
      <form class="surface-card portal-form" (submit)="$event.preventDefault(); create()">
        <h2>{{ 'invites.new' | translate }}</h2>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ 'invites.occupancyLabel' | translate }}</mat-label>
          <mat-select [formControl]="occupancy">
            @for (option of choices; track option) {
              <mat-option [value]="option">{{
                'invites.occupancy.' + option | translate
              }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <button mat-flat-button type="submit" [disabled]="task.running() || created() !== null">
          {{ (task.running() ? 'common.loading' : 'invites.create') | translate }}
        </button>
        @if (task.failure()) {
          <p role="alert">{{ task.failure() | translate }}</p>
        }
      </form>
      @if (created(); as invitation) {
        <article class="surface-card" aria-live="polite">
          <h2>{{ 'invites.ready' | translate }}</h2>
          <p>{{ 'invites.oneTime' | translate }}</p>
          <p><rumi-lima-time [value]="invitation.expiresAt" /></p>
          <p class="invite-link">{{ invitation.url }}</p>
          @if (qr(); as image) {
            <img
              class="invite-qr"
              [src]="image"
              width="160"
              height="160"
              [alt]="'invites.qr' | translate"
            />
          }
          <div class="row-actions">
            <button mat-stroked-button type="button" (click)="copy(invitation.url)">
              {{ 'invites.copy' | translate }}
            </button>
            <a mat-stroked-button [href]="whatsapp()" target="_blank" rel="noopener noreferrer">{{
              'invites.share' | translate
            }}</a>
            <button mat-button type="button" (click)="dismiss()">
              {{ 'common.close' | translate }}
            </button>
          </div>
        </article>
      }
      <rumi-data-state [state]="data.state()" (retry)="data.reload()" />
      @if (data.state(); as current) {
        @if (current.status === 'ready') {
          <article class="surface-card">
            <h2>{{ 'invites.history' | translate }}</h2>
            @if (current.data.length === 0) {
              <p>{{ 'invites.empty' | translate }}</p>
            }
            <ul class="data-list">
              @for (item of current.data; track item.id) {
                <li class="stack">
                  <strong>{{ 'invites.occupancy.' + item.occupancy | translate }}</strong>
                  <span class="badge">{{ 'invites.status.' + item.status | translate }}</span>
                  <span
                    >{{ 'invites.expires' | translate }} <rumi-lima-time [value]="item.expiresAt"
                  /></span>
                </li>
              }
            </ul>
            <div class="row-actions">
              <button mat-button type="button" (click)="data.reload()">
                {{ 'common.refresh' | translate }}
              </button>
            </div>
          </article>
        }
      }
    </section>
  `,
})
export class InvitationsPage {
  private readonly gateway = inject(BuildingGateway);
  private readonly document = inject(DOCUMENT);
  private readonly notices = inject(Notifications);
  protected readonly id = routeBuildingId();
  protected readonly choices: Occupancy[] = ['OWNER', 'TENANT'];
  protected readonly occupancy = new FormControl<Occupancy>('OWNER', { nonNullable: true });
  protected readonly task = actionState();
  protected readonly created = signal<ShareableInvitation | null>(null);
  protected readonly qr = signal('');
  protected readonly data = loadResource(this.id, (id) => this.gateway.invitations(id));
  protected readonly whatsapp = computed(
    () => 'https://wa.me/?text=' + encodeURIComponent(this.created()?.url ?? ''),
  );

  protected create(): void {
    if (this.created()) return;
    this.task.run(
      () => this.gateway.invite(this.id(), this.occupancy.value),
      (result) => {
        const link = new URL('invitation', this.document.baseURI);
        link.hash = new URLSearchParams({ token: result.token }).toString();
        const invitation = { url: link.href, expiresAt: result.expiresAt };
        this.created.set(invitation);
        this.data.reload();
        void import('qrcode')
          .then(({ toDataURL }) => toDataURL(link.href, { width: 160, margin: 2 }))
          .then((image) => {
            if (this.created() === invitation) this.qr.set(image);
          })
          .catch(() => this.notices.show('errors.unexpected'));
      },
    );
  }

  protected async copy(value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      this.notices.show('invites.copied');
    } catch {
      this.notices.show('invites.copyError');
    }
  }

  protected dismiss(): void {
    this.created.set(null);
    this.qr.set('');
  }
}
