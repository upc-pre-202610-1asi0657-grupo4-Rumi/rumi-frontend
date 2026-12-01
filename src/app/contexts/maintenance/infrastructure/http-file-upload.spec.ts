import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { HttpFileUpload } from './http-file-upload';

const photo = new File(['image bytes'], 'wall.jpg', { type: 'image/jpeg' });
const uploadUrl = 'https://storage.example.test/wall.jpg?signature=fixture';
const photoUrl = 'https://storage.example.test/wall.jpg';
let http: HttpTestingController;
let upload: HttpFileUpload;

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  http = TestBed.inject(HttpTestingController);
  upload = TestBed.inject(HttpFileUpload);
});

afterEach(() => http.verify());

describe('damage photo upload', () => {
  it('signs the type and size, sends the raw file and returns the canonical photo URL', async () => {
    const result = firstValueFrom(upload.attach(photo, 'building'));
    const sign = http.expectOne({ method: 'POST', url: '/api/v1/uploads/presigned' });
    expect(sign.request.body).toEqual({
      buildingId: 'building',
      purpose: 'DAMAGE_REPORT',
      contentType: photo.type,
      sizeBytes: photo.size,
    });
    sign.flush({
      uploadUrl,
      photoUrl,
      headers: { 'Content-Type': photo.type },
      readUrl: uploadUrl,
    });
    const transfer = http.expectOne({ method: 'PUT', url: uploadUrl });
    expect(transfer.request.body).toBe(photo);
    expect(transfer.request.headers.get('Content-Type')).toBe('image/jpeg');
    expect(transfer.request.headers.has('Authorization')).toBe(false);
    transfer.flush('');
    expect(await result).toBe(photoUrl);
  });

  it('propagates storage failure and rejects empty files before requesting a signature', async () => {
    await expect(
      firstValueFrom(upload.attach(new File([], 'empty.jpg', { type: photo.type }), 'building')),
    ).rejects.toMatchObject({ status: 400 });
    http.expectNone('/api/v1/uploads/presigned');

    const result = firstValueFrom(upload.attach(photo, 'building'));
    http.expectOne('/api/v1/uploads/presigned').flush({
      uploadUrl,
      photoUrl,
      headers: { 'Content-Type': photo.type },
    });
    http.expectOne(uploadUrl).flush('signature expired', { status: 403, statusText: 'Forbidden' });
    await expect(result).rejects.toMatchObject({ status: 403 });
  });
});
