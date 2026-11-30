import { Observable } from 'rxjs';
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

export abstract class BuildingGateway {
  abstract details(id: string): Observable<Building>;
  abstract create(input: BuildingInput): Observable<Building>;
  abstract sensors(id: string): Observable<Sensor[]>;
  abstract addSensor(id: string, zone: string, type: SensorType): Observable<Sensor>;
  abstract updateSensor(id: string, status: SensorStatus): Observable<Sensor>;
  abstract residents(id: string): Observable<BuildingResident[]>;
  abstract invitations(id: string): Observable<Invitation[]>;
  abstract invite(id: string, occupancy: Occupancy): Observable<CreatedInvitation>;
  abstract accept(token: string): Observable<Membership>;
}

export abstract class BuildingResidentRemoval {
  abstract removeResident(buildingId: string, userId: string, reason: string): Observable<void>;
}
