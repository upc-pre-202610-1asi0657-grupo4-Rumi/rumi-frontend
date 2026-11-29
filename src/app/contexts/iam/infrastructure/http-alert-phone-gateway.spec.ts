import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HttpAlertPhoneGateway } from './http-alert-phone-gateway';

const url = '/api/v1/users/me/alert-phone';
const maskedPhone = '+51******321';

let api: HttpAlertPhoneGateway;
let http: HttpTestingController;

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  api = TestBed.inject(HttpAlertPhoneGateway);
  http = TestBed.inject(HttpTestingController);
});
afterEach(() => http.verify());

describe('IAM alert phone HTTP adapter', () => {
  it('reads only the masked phone', async () => {
    const result = firstValueFrom(api.current());
    http.expectOne({ url, method: 'GET' }).flush({
      maskedPhone,
      consentVersion: 'sms-emergencia-v1',
      consentedAt: '2026-11-29T15:00:00Z',
    });
    expect(await result).toBe(maskedPhone);
  });

  it('treats 404 as no phone configured', async () => {
    const result = firstValueFrom(api.current());
    http.expectOne({ url, method: 'GET' }).flush(null, { status: 404, statusText: 'Not Found' });
    expect(await result).toBeNull();
  });

  it('rejects a response containing an unmasked number', async () => {
    const result = firstValueFrom(api.current());
    http.expectOne({ url, method: 'GET' }).flush({ maskedPhone: '+51987654321' });
    await expect(result).rejects.toMatchObject({ status: 502 });
  });

  it('sends the phone with explicit, versioned consent', async () => {
    const result = firstValueFrom(api.giveConsent('+51987654321'));
    const request = http.expectOne({ url, method: 'PUT' });
    expect(request.request.body).toEqual({
      phone: '+51987654321',
      smsConsent: true,
      consentVersion: 'sms-emergencia-v1',
    });
    request.flush({ maskedPhone });
    expect(await result).toBe(maskedPhone);
  });

  it('withdraws consent with a bodyless DELETE', async () => {
    const result = firstValueFrom(api.withdraw());
    const request = http.expectOne({ url, method: 'DELETE' });
    expect(request.request.body).toBeNull();
    request.flush(null, { status: 204, statusText: 'No Content' });
    await expect(result).resolves.toBeNull();
  });
});
