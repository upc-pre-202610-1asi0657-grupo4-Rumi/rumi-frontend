import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AlertsPanel } from '../contexts/notification/presentation/alerts-panel';
import { routeBuildingId } from '../core/http/building-route';

@Component({
  selector: 'rumi-alerts-page',
  imports: [AlertsPanel],
  template:
    '<rumi-alerts-panel [buildingId]="id()" [manage]="manage" [root]="manage ? \'/building\' : \'/resident\'" />',
})
export class AlertsPage {
  protected readonly id = routeBuildingId();
  protected readonly manage = inject(ActivatedRoute).snapshot.data['manage'] === true;
}
