import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { endpoint, inlineHttpErrors } from '../../../core/http/gateway';
import { BuildingGateway } from '../application/building-gateway';
import {
  Building,
  BuildingInput,
  BuildingResident,
  CreatedInvitation,
  Invitation,
  Membership,
  Occupancy,
  Sensor,
  SensorStatus,
  SensorType,
} from '../domain/building';
import {
  assembleBuilding,
  assembleCreatedInvitation,
  assembleInvitation,
  assembleMembership,
  assembleSensor,
} from './building-assembler';

@Injectable({ providedIn: 'root' })
export class HttpBuildingGateway extends BuildingGateway {
  private readonly http = inject(HttpClient);

  override details(id: string) {
    return this.http
      .get<Building>(endpoint('/buildings/') + encodeURIComponent(id))
      .pipe(map(assembleBuilding));
  }

  override create(input: BuildingInput) {
    return this.http.post<Building>(endpoint('/buildings'), input).pipe(map(assembleBuilding));
  }

  override sensors(id: string) {
    return this.http
      .get<Sensor[]>(this.sensorPath(id))
      .pipe(map((rows) => rows.map(assembleSensor)));
  }

  override addSensor(id: string, zone: string, type: SensorType) {
    return this.http.post<Sensor>(this.sensorPath(id), { zone, type }).pipe(map(assembleSensor));
  }

  override updateSensor(id: string, status: SensorStatus) {
    return this.http
      .patch<Sensor>(endpoint('/sensors/') + encodeURIComponent(id) + '/status', {
        status,
      })
      .pipe(map(assembleSensor));
  }

  override residents(id: string) {
    return this.http.get<BuildingResident[]>(
      endpoint('/buildings/') + encodeURIComponent(id) + '/residents',
      { context: new HttpContext().set(inlineHttpErrors, true) },
    );
  }

  override invitations(id: string) {
    return this.http
      .get<Invitation[]>(endpoint('/invitations'), { params: { buildingId: id } })
      .pipe(map((rows) => rows.map(assembleInvitation)));
  }

  override invite(id: string, occupancy: Occupancy) {
    return this.http
      .post<CreatedInvitation>(endpoint('/invitations'), {
        buildingId: id,
        occupancy,
      })
      .pipe(map(assembleCreatedInvitation));
  }

  override accept(token: string) {
    return this.http
      .post<Membership>(
        endpoint('/invitations/accept'),
        { token },
        { context: new HttpContext().set(inlineHttpErrors, true) },
      )
      .pipe(map(assembleMembership));
  }

  private sensorPath(id: string): string {
    return endpoint('/buildings/') + encodeURIComponent(id) + '/sensors';
  }
}
