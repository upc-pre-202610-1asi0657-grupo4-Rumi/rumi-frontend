import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { HttpSafetyGateway } from './http-safety-gateway';

describe('checklist history', () => {
  it('gets the administrator results scoped to the selected building', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const gateway = TestBed.inject(HttpSafetyGateway);
    const http = TestBed.inject(HttpTestingController);
    const row = {
      id: 'response',
      templateId: 'template',
      buildingId: 'building',
      residentUserId: 'resident',
      submittedAt: '2026-12-01T09:50:00Z',
      answers: [{ itemId: 'one', checked: true }],
    };
    const result = firstValueFrom(gateway.results('building'));
    http
      .expectOne({ method: 'GET', url: '/api/v1/checklists/responses?buildingId=building' })
      .flush([row]);
    expect(await result).toEqual([row]);
    http.verify();
  });
});
