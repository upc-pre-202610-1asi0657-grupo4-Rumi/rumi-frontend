import { describe, expect, it } from 'vitest';
import { assemblePlan, assembleResponse, assembleTemplate } from './safety-assembler';

// Example responses from the service’s develop OpenAPI document.
describe('safety response assemblers', () => {
  it('maps evacuation routes and assembly points', () => {
    const data = {
      id: 'a1b2c3d4-0001-4000-8000-000000000001',
      buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
      version: 1,
      updatedAt: '2026-11-20T15:00:00Z',
      routes: [
        {
          id: 'a1b2c3d4-0002-4000-8000-000000000001',
          description: 'Main stairs, north wing',
          mapUrl: 'https://maps.example.com/rumi/routes/main-stairs.png',
        },
        {
          id: 'a1b2c3d4-0002-4000-8000-000000000002',
          description: 'Rear exit to the courtyard',
          mapUrl: 'https://maps.example.com/rumi/routes/rear-exit.png',
        },
      ],
      safePoints: [
        {
          id: 'a1b2c3d4-0003-4000-8000-000000000002',
          name: 'Meeting point: courtyard',
          location: {
            latitude: -12.0466,
            longitude: -77.0431,
          },
        },
        {
          id: 'a1b2c3d4-0003-4000-8000-000000000001',
          name: 'Meeting point: park in front of the building',
          location: {
            latitude: -12.0464,
            longitude: -77.0428,
          },
        },
      ],
    } as const;
    const result = assemblePlan(data);
    expect(result).toMatchObject({
      buildingId: data.buildingId,
      safePoints: data.safePoints,
      routes: data.routes,
    });
  });

  it('maps the current checklist in item order', () => {
    const data = {
      id: 'b1b2c3d4-0001-4000-8000-000000000001',
      name: 'POST_EARTHQUAKE_SELF_CHECK',
      version: 1,
      items: [
        {
          id: 'b1b2c3d4-0002-4000-8000-000000000001',
          position: 1,
          label: 'Gas: do you smell gas or hear a leak?',
        },
        {
          id: 'b1b2c3d4-0002-4000-8000-000000000002',
          position: 2,
          label: 'Cracks: do you see new cracks in walls, floors or columns?',
        },
        {
          id: 'b1b2c3d4-0002-4000-8000-000000000003',
          position: 3,
          label: 'Electricity: are there exposed wires, sparks or a power failure?',
        },
      ],
    } as const;
    const result = assembleTemplate(data);
    expect(result.items).toEqual(data.items);
  });

  it('maps the submitted answers', () => {
    const data = {
      id: 'c1b2c3d4-0001-4000-8000-000000000001',
      templateId: 'b1b2c3d4-0001-4000-8000-000000000001',
      residentUserId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      buildingId: '7a9b3c1d-2e4f-4b6a-8c0d-1e2f3a4b5c6d',
      submittedAt: '2026-11-20T15:05:00Z',
      answers: [
        {
          itemId: 'b1b2c3d4-0002-4000-8000-000000000001',
          checked: false,
        },
        {
          itemId: 'b1b2c3d4-0002-4000-8000-000000000002',
          checked: true,
        },
        {
          itemId: 'b1b2c3d4-0002-4000-8000-000000000003',
          checked: false,
        },
      ],
    } as const;
    const result = assembleResponse(data);
    expect(result.answers).toEqual(data.answers);
  });
});
