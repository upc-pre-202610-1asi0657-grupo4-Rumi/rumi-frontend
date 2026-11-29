import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { AlertsPanel } from '../contexts/notification/presentation/alerts-panel';
import { routeBuildingId } from '../core/http/building-route';

@Component({
  selector: 'rumi-alerts-page',
  imports: [AlertsPanel],
  template:
    '<rumi-alerts-panel [buildingId]="id()" [alertId]="alertId()" [manage]="manage" [root]="manage ? \'/building\' : \'/resident\'" />',
})
export class AlertsPage {
  protected readonly id = routeBuildingId();
  private readonly route = inject(ActivatedRoute);
  protected readonly alertId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('alertId'))),
    { initialValue: null },
  );
  protected readonly manage = this.route.snapshot.data['manage'] === true;
}
