import { describe, expect, it } from 'vitest';
import {
  assembleBuilding,
  assembleCreatedInvitation,
  assembleInvitation,
  assembleMembership,
  assembleSensor,
} from './building-assembler';

// Example responses from the service’s develop OpenAPI document.
describe('building response assemblers', () => {
  it('maps a registered building', () => {
    const data = {
      id: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
      name: 'Torre Miraflores',
      address: 'Av. Larco 1234, Miraflores',
      floors: 12,
      constructionYear: 2015,
      units: 48,
      status: 'PENDING_SENSORS',
      administratorUserId: 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f',
    } as const;
    const result = assembleBuilding(data);
    expect(result).toEqual(data);
  });

  it('maps the activated sensor', () => {
    const data = {
      id: '5d1c2f0e-8f4a-4a53-9a7e-0f3b1c9d7a11',
      buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
      zone: 'FLOOR-3-NORTH',
      type: 'ACCELEROMETER',
      status: 'ACTIVE',
    } as const;
    const result = assembleSensor(data);
    expect(result).toEqual(data);
  });

  it('allows viewing the token only in the created invitation', () => {
    const data = {
      id: 'b7e6d5c4-3a2b-4c1d-9e8f-7a6b5c4d3e2f',
      buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
      occupancy: 'OWNER',
      status: 'PENDING',
      createdAt: '2026-11-28T15:30:00Z',
      expiresAt: '2026-12-05T15:30:00Z',
      token: '3q2-7wE5vL0nYk9sXc4R1aB8dF6gH2jK5mN7pQ9rS1t',
      invitationUrl:
        'http://localhost:4200/invitacion#token=3q2-7wE5vL0nYk9sXc4R1aB8dF6gH2jK5mN7pQ9rS1t',
    } as const;
    const result = assembleCreatedInvitation(data);
    expect(result.token).toBe(data.token);
    expect(assembleInvitation(data)).not.toHaveProperty('token');
  });

  it('maps the listed invitation', () => {
    const data = (
      [
        {
          id: 'b7e6d5c4-3a2b-4c1d-9e8f-7a6b5c4d3e2f',
          buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
          occupancy: 'OWNER',
          status: 'PENDING',
          createdAt: '2026-11-28T15:30:00Z',
          expiresAt: '2026-12-05T15:30:00Z',
          usedAt: null,
        },
      ] as const
    )[0];
    const result = assembleInvitation(data);
    expect(result.id).toBe(data.id);
    expect(result).not.toHaveProperty('token');
  });

  it('maps the membership accepted by the resident', () => {
    const data = {
      buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
      occupancy: 'OWNER',
      joinedAt: '2026-11-29T10:00:00Z',
    } as const;
    const result = assembleMembership(data);
    expect(result).toEqual(data);
  });
});
