import { describe, expect, it } from 'vitest';
import { assembleDamageBoard, assembleInspection, assembleReport } from './maintenance-assembler';

// Example responses from the service’s develop OpenAPI document.
describe('maintenance response assemblers', () => {
  it('maps findings reported for a scheduled inspection', () => {
    const data = {
      id: '3e1f5a7c-2b4d-4c6e-8f0a-1b3d5f7a9c21',
      buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
      engineerName: 'Ing. Carla Mendoza',
      scheduledDate: '2026-11-27',
      status: 'IN_PROGRESS',
      highestSeverity: 'HIGH',
      createdAt: '2026-11-20T16:00:00Z',
      startedAt: '2026-11-27T15:00:00Z',
      completedAt: null,
      findings: [
        {
          id: '5b7d9f1a-3c5e-4a7b-9d1f-3e5a7c9e1b24',
          notes: 'Diagonal crack of 3 mm in the beam of axis B-2',
          severity: 'HIGH',
          photoUrl: 'https://storage.example.com/rumi/inspections/beam-b2.jpg',
          photoTakenAt: '2026-11-27T15:10:00Z',
          recordedAt: '2026-11-27T15:12:00Z',
        },
      ],
    } as const;
    const result = assembleInspection(data);
    expect(result.findings?.[0].notes).toBe(data.findings[0].notes);
    expect(result.findings?.[0]).not.toHaveProperty('photoUrl');
  });

  it('maps a newly reported and unassessed damage report', () => {
    const data = {
      id: '8c2e4a6f-1b3d-4f5a-9c7e-2d4f6a8c0e13',
      buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
      residentUserId: 'd4e5f6a7-b8c9-4d0e-9f1a-2b3c4d5e6f70',
      description: 'Crack in the wall next to the elevator',
      zone: 'FLOOR-2-EAST',
      photoUrl: 'https://storage.example.com/rumi/damage/floor2-wall.jpg',
      photoTakenAt: '2026-11-20T13:45:00Z',
      severity: null,
      status: 'REPORTED',
      generatedInspectionId: null,
      reportedAt: '2026-11-20T13:50:00Z',
      reviewedAt: null,
      resolvedAt: null,
    } as const;
    const result = assembleReport(data);
    expect(result.severity).toBeNull();
    expect(result).not.toHaveProperty('residentUserId');
  });

  it('flattens the damage board by zone and severity', () => {
    const data = {
      buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
      totalReports: 3,
      zones: [
        {
          zone: 'FLOOR-2-EAST',
          totalReports: 2,
          highestSeverity: 'HIGH',
          groups: [
            {
              severity: 'HIGH',
              reports: [
                {
                  id: '9d3f5b7a-2c4e-4a6b-8d0f-3e5a7b9d1f35',
                  buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
                  residentUserId: 'd4e5f6a7-b8c9-4d0e-9f1a-2b3c4d5e6f70',
                  description: 'Column with spalled concrete in the parking access',
                  zone: 'FLOOR-2-EAST',
                  photoUrl: 'https://storage.example.com/rumi/damage/floor2-column.jpg',
                  photoTakenAt: null,
                  severity: 'HIGH',
                  status: 'UNDER_REVIEW',
                  generatedInspectionId: '6a8c0e2b-4d6f-4a1c-8e3b-5d7f9b1d3f46',
                  reportedAt: '2026-11-10T14:00:00Z',
                  reviewedAt: '2026-11-10T16:00:00Z',
                  resolvedAt: null,
                },
              ],
            },
            {
              severity: 'UNASSESSED',
              reports: [
                {
                  id: '8c2e4a6f-1b3d-4f5a-9c7e-2d4f6a8c0e13',
                  buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
                  residentUserId: 'd4e5f6a7-b8c9-4d0e-9f1a-2b3c4d5e6f70',
                  description: 'Crack in the wall next to the elevator',
                  zone: 'FLOOR-2-EAST',
                  photoUrl: 'https://storage.example.com/rumi/damage/floor2-wall.jpg',
                  photoTakenAt: '2026-11-20T13:45:00Z',
                  severity: null,
                  status: 'REPORTED',
                  generatedInspectionId: null,
                  reportedAt: '2026-11-20T13:50:00Z',
                  reviewedAt: null,
                  resolvedAt: null,
                },
              ],
            },
          ],
        },
        {
          zone: 'STAIRWELL-B',
          totalReports: 1,
          highestSeverity: 'MEDIUM',
          groups: [
            {
              severity: 'MEDIUM',
              reports: [
                {
                  id: '1e4a6c8b-3d5f-4b7c-9e1a-4f6b8d0f2a57',
                  buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
                  residentUserId: 'd4e5f6a7-b8c9-4d0e-9f1a-2b3c4d5e6f70',
                  description: 'Loose handrail between the third and fourth floor',
                  zone: 'STAIRWELL-B',
                  photoUrl: 'https://storage.example.com/rumi/damage/stairwell-handrail.jpg',
                  photoTakenAt: null,
                  severity: 'MEDIUM',
                  status: 'UNDER_REVIEW',
                  generatedInspectionId: null,
                  reportedAt: '2026-11-15T09:30:00Z',
                  reviewedAt: '2026-11-15T12:00:00Z',
                  resolvedAt: null,
                },
              ],
            },
          ],
        },
      ],
    } as const;
    const result = assembleDamageBoard(data);
    expect(result.length).toBe(data.totalReports);
    expect(result[0].zone).toBe(data.zones[0].zone);
  });
});
