import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { routeBuildingId } from '../core/http/building-route';
import { BuildingOverview } from './building-overview';

@Component({
  selector: 'rumi-overview-page',
  imports: [BuildingOverview],
  template: '<rumi-building-overview [buildingId]="id()" [admin]="admin" />',
})
export class OverviewPage {
  protected readonly id = routeBuildingId();
  protected readonly admin = inject(ActivatedRoute).snapshot.data['manage'] === true;
}
