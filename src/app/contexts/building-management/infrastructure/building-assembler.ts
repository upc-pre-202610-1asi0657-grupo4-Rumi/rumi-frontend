import { Building, CreatedInvitation, Invitation, Membership, Sensor } from '../domain/building';

export function assembleBuilding(dto: Building): Building {
  const { id, name, address, floors, constructionYear, units, administratorUserId, status } = dto;
  return { id, name, address, floors, constructionYear, units, administratorUserId, status };
}

export function assembleSensor(dto: Sensor): Sensor {
  const { id, buildingId, zone, type, status } = dto;
  return { id, buildingId, zone, type, status };
}

export function assembleInvitation(dto: Invitation): Invitation {
  const { id, buildingId, occupancy, status, createdAt, expiresAt, usedAt } = dto;
  return { id, buildingId, occupancy, status, createdAt, expiresAt, usedAt };
}

export function assembleCreatedInvitation(dto: CreatedInvitation): CreatedInvitation {
  const { token, invitationUrl } = dto;
  return { ...assembleInvitation(dto), token, invitationUrl };
}

export function assembleMembership(dto: Membership): Membership {
  const { buildingId, occupancy, joinedAt } = dto;
  return { buildingId, occupancy, joinedAt };
}
