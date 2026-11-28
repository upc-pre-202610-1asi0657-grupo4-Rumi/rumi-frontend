import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { routeBuildingId } from '../../../core/http/building-route';
import { actionState, loadResource } from '../../../core/http/resource';
import { DataState } from '../../../shared/presentation/data-state';
import { LimaTime } from '../../../shared/presentation/lima-time';
import { SafetyGateway } from '../application/safety-gateway';
import { ChecklistResponse } from '../domain/safety';

@Component({
  selector: 'rumi-checklist-page',
  imports: [DataState, LimaTime, MatButtonModule, MatCheckboxModule, TranslatePipe],
  template: `
    <section class="portal-page">
      <header class="portal-heading">
        <h1>{{ (manage ? 'safety.results' : 'safety.checklist') | translate }}</h1>
      </header>
      @if (results; as resultsResource) {
        <rumi-data-state [state]="resultsResource.state()" (retry)="resultsResource.reload()" />
        @if (resultsResource.state(); as result) {
          @if (result.status === 'ready') {
            <article class="surface-card">
              @if (result.data; as rows) {
                @if (rows.length === 0) {
                  <p>{{ 'safety.noResults' | translate }}</p>
                }
                <ul class="data-list">
                  @for (row of rows; track row.id) {
                    <li class="stack">
                      <strong>{{
                        'safety.itemsCompleted'
                          | translate: { checked: completed(row), total: row.answers.length }
                      }}</strong>
                      <rumi-lima-time [value]="row.submittedAt" />
                    </li>
                  }
                </ul>
              } @else {
                <p>{{ 'safety.resultsUnavailable' | translate }}</p>
              }
            </article>
          }
        }
      } @else if (template; as templateResource) {
        <p class="status-note">{{ 'alerts.followGuidance' | translate }}</p>
        <rumi-data-state [state]="templateResource.state()" (retry)="templateResource.reload()" />
        @if (templateResource.state(); as current) {
          @if (current.status === 'ready') {
            <article class="surface-card">
              <h2>{{ current.data.name }}</h2>
              @for (item of current.data.items; track item.id) {
                <mat-checkbox
                  [checked]="checked().has(item.id)"
                  [disabled]="task.running() || submitted() !== null"
                  (change)="toggle(item.id, $event.checked)"
                  >{{ item.label }}</mat-checkbox
                >
              }
              <div class="row-actions">
                <button
                  mat-flat-button
                  type="button"
                  [disabled]="task.running() || submitted() !== null"
                  (click)="submit()"
                >
                  {{ 'safety.submit' | translate }}
                </button>
              </div>
              @if (submitted(); as result) {
                <p role="status">
                  {{ 'safety.submitted' | translate }}
                  <rumi-lima-time [value]="result.submittedAt" />
                </p>
              }
              @if (task.failure()) {
                <p role="alert">{{ task.failure() | translate }}</p>
              }
            </article>
          }
        }
      }
    </section>
  `,
})
export class ChecklistPage {
  private readonly api = inject(SafetyGateway);
  protected readonly manage = inject(ActivatedRoute).snapshot.data['manage'] === true;
  protected readonly id = routeBuildingId();
  protected readonly task = actionState();
  protected readonly checked = signal<ReadonlySet<string>>(new Set());
  protected readonly submitted = signal<ChecklistResponse | null>(null);
  protected readonly template = this.manage
    ? null
    : loadResource(
        computed(() => true),
        () => this.api.template(),
      );
  protected readonly results = this.manage
    ? loadResource(this.id, (id) => this.api.results(id))
    : null;

  protected completed(response: ChecklistResponse): number {
    return response.answers.filter((answer) => answer.checked).length;
  }

  protected toggle(id: string, checked: boolean): void {
    this.checked.update((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  protected submit(): void {
    const current = this.template?.state();
    if (current?.status !== 'ready' || this.submitted()) return;
    const answers = current.data.items.map((item) => ({
      itemId: item.id,
      checked: this.checked().has(item.id),
    }));
    this.task.run(
      () => this.api.submit(this.id(), current.data.id, answers),
      (result) => this.submitted.set(result),
    );
  }
}
