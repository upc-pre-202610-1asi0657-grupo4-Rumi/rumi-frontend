export interface BuildingInput {
  name: string;
  address: string;
  floors: number;
  constructionYear: number;
  units: number;
}

export interface Building extends BuildingInput {
  id: string;
  administratorUserId: string;
  status: 'PENDING_SENSORS' | 'ACTIVE';
}

export type SensorType = 'ACCELEROMETER' | 'INCLINOMETER';
export type SensorStatus = 'PENDING' | 'ACTIVE' | 'INACTIVE';

export interface Sensor {
  id: string;
  buildingId: string;
  zone: string;
  type: SensorType;
  status: SensorStatus;
}

export type Occupancy = 'OWNER' | 'TENANT';
export type InvitationStatus = 'PENDING' | 'USED' | 'EXPIRED';

export interface Invitation {
  id: string;
  buildingId: string;
  occupancy: Occupancy;
  status: InvitationStatus;
  createdAt: string;
  expiresAt: string;
  usedAt?: string | null;
}

export interface CreatedInvitation extends Invitation {
  token: string;
  invitationUrl: string;
}

export interface Membership {
  buildingId: string;
  occupancy: Occupancy;
  joinedAt: string;
}

export interface BuildingResident {
  userId: string;
  fullName: string;
  occupancy: Occupancy;
  joinedAt: string;
}
