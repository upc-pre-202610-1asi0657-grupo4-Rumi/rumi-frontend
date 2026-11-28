import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { endpoint, inlineHttpErrors } from '../../../core/http/gateway';
import { BuildingGateway } from '../application/building-gateway';
import {
  Building,
  BuildingInput,
  CreatedInvitation,
  Invitation,
  Membership,
  Occupancy,
  Sensor,
  SensorStatus,
  SensorType,
} from '../domain/building';

@Injectable({ providedIn: 'root' })
export class HttpBuildingGateway extends BuildingGateway {
  private readonly http = inject(HttpClient);

  override details(id: string) {
    return this.http.get<Building>(endpoint('/buildings/') + encodeURIComponent(id));
  }

  override create(input: BuildingInput) {
    return this.http.post<Building>(endpoint('/buildings'), input);
  }

  override sensors(id: string) {
    return this.http.get<Sensor[]>(this.sensorPath(id));
  }

  override addSensor(id: string, zone: string, type: SensorType) {
    return this.http.post<Sensor>(this.sensorPath(id), { zone, type });
  }

  override updateSensor(id: string, status: SensorStatus) {
    return this.http.patch<Sensor>(endpoint('/sensors/') + encodeURIComponent(id) + '/status', {
      status,
    });
  }

  override invitations(id: string) {
    return this.http.get<Invitation[]>(endpoint('/invitations'), { params: { buildingId: id } });
  }

  override invite(id: string, occupancy: Occupancy) {
    return this.http.post<CreatedInvitation>(endpoint('/invitations'), {
      buildingId: id,
      occupancy,
    });
  }

  override accept(token: string) {
    return this.http.post<Membership>(
      endpoint('/invitations/accept'),
      { token },
      { context: new HttpContext().set(inlineHttpErrors, true) },
    );
  }

  private sensorPath(id: string): string {
    return endpoint('/buildings/') + encodeURIComponent(id) + '/sensors';
  }
}
