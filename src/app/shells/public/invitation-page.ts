import { DOCUMENT, Location } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { BuildingGateway } from '../../contexts/building-management/application/building-gateway';
import {
  InvitationFlow,
  invitationError,
} from '../../contexts/building-management/application/invitation-flow';
import { refreshMembership } from '../../contexts/building-management/application/membership-refresh';
import { AuthFacade } from '../../contexts/iam/application/auth-facade';
import { actionState } from '../../core/http/resource';
import { LanguageSwitch } from '../../shared/presentation/language-switch';

@Component({
  selector: 'rumi-invitation-page',
  imports: [
    LanguageSwitch,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    RouterLink,
    TranslatePipe,
  ],
  host: { class: 'status-page' },
  template: `
    <header class="public-topbar">
      <a class="wordmark" routerLink="/"
        ><img
          src="assets/brand/rumi-logo.png"
          width="2508"
          height="627"
          [alt]="'common.appName' | translate"
      /></a>
      <rumi-language-switch />
    </header>
    <main id="main-content" tabindex="-1" class="status-content">
      <section class="surface-card portal-form">
        <h1>{{ 'join.title' | translate }}</h1>
        @if (membership(); as item) {
          <p role="status">
            {{ (syncTask.running() ? 'buildings.syncing' : 'join.accepted') | translate }}
          </p>
          <button
            mat-flat-button
            type="button"
            [disabled]="syncTask.running()"
            [attr.aria-busy]="syncTask.running()"
            (click)="enter(item.buildingId)"
          >
            {{ 'common.continue' | translate }}
          </button>
          @if (syncTask.failure()) {
            <p role="alert">{{ syncTask.failure() | translate }}</p>
          }
        } @else if (!flow.hasToken()) {
          <p>{{ 'join.missing' | translate }}</p>
          <form class="stack" (submit)="$event.preventDefault(); openLink()">
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>{{ 'join.link' | translate }}</mat-label>
              <input matInput [formControl]="link" type="url" autocomplete="off" />
              <mat-error>{{ 'join.invalid' | translate }}</mat-error>
            </mat-form-field>
            <div class="row-actions">
              <button mat-flat-button type="submit">{{ 'common.continue' | translate }}</button>
            </div>
          </form>
        } @else if (!auth.session()) {
          <p>{{ 'join.signInFirst' | translate }}</p>
          <div class="row-actions">
            <a mat-flat-button routerLink="/register/resident" [queryParams]="returnQuery">{{
              'auth.registerResident' | translate
            }}</a>
            <a mat-stroked-button routerLink="/login" [queryParams]="returnQuery">{{
              'auth.login.title' | translate
            }}</a>
          </div>
        } @else if (auth.session()?.role !== 'RESIDENT') {
          <p role="status">{{ 'join.role' | translate }}</p>
          <div class="row-actions">
            <button mat-stroked-button type="button" (click)="switchAccount()">
              {{ 'common.signOut' | translate }}
            </button>
          </div>
        } @else {
          <p>{{ 'join.ready' | translate }}</p>
          <div class="row-actions">
            <button
              mat-flat-button
              type="button"
              [disabled]="acceptTask.running()"
              (click)="accept()"
            >
              {{ 'join.accept' | translate }}
            </button>
          </div>
          @if (acceptTask.failure()) {
            <p role="alert">{{ acceptTask.failure() | translate }}</p>
          }
        }
        @if (invalid()) {
          <p role="alert">{{ 'join.invalid' | translate }}</p>
        }
      </section>
    </main>
  `,
})
export class InvitationPage {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly gateway = inject(BuildingGateway);
  protected readonly auth = inject(AuthFacade);
  protected readonly flow = inject(InvitationFlow);
  protected readonly invalid = signal(false);
  protected readonly link = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  protected readonly returnQuery = { returnUrl: '/invitation' };
  protected readonly acceptTask = actionState();
  protected readonly syncTask = actionState();
  protected readonly membership = computed(() =>
    this.flow.membershipFor(this.auth.session()?.userId),
  );

  constructor() {
    const location = inject(Location);
    inject(ActivatedRoute)
      .fragment.pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((fragment) => {
        if (fragment === null) return;
        const valid = this.flow.capture(fragment);
        if (!valid) this.flow.clear();
        this.invalid.set(!valid);
        location.replaceState('/invitation');
      });
  }

  protected openLink(): void {
    this.invalid.set(false);
    this.link.markAsTouched();
    if (this.link.invalid) return;
    try {
      const url = new URL(this.link.value, this.document.baseURI);
      const expected = new URL('invitation', this.document.baseURI);
      const alias = new URL('invitacion', this.document.baseURI);
      if (
        url.origin !== expected.origin ||
        (url.pathname !== expected.pathname && url.pathname !== alias.pathname) ||
        !this.flow.capture(url.hash)
      ) {
        this.invalid.set(true);
        return;
      }
      this.link.reset();
    } catch {
      this.invalid.set(true);
    }
  }

  protected switchAccount(): void {
    this.auth.signOut();
    void this.router.navigate(['/login'], { queryParams: this.returnQuery });
  }

  protected accept(): void {
    const token = this.flow.pending();
    const user = this.auth.session();
    if (!token || user?.role !== 'RESIDENT') return;
    this.acceptTask.run(
      () => this.gateway.accept(token),
      (membership) => {
        this.flow.complete(user.userId, membership);
        this.enter(membership.buildingId);
      },
      invitationError,
    );
  }

  protected enter(id: string): void {
    this.syncTask.run(
      () => refreshMembership(this.auth, id),
      () => {
        this.flow.clear();
        void this.router.navigate(['/resident', id], { replaceUrl: true });
      },
      () => 'invites.syncPending',
    );
  }
}
