import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, switchMap, throwError } from 'rxjs';
import { endpoint, gatewayError, inlineHttpErrors } from '../../../core/http/gateway';
import { FileUpload } from '../application/maintenance-gateway';
import { validDamagePhoto } from '../domain/damage-photo';

interface PhotoUploadResponse {
  uploadUrl: string;
  photoUrl: string;
  headers: Record<string, string>;
}

@Injectable({ providedIn: 'root' })
export class HttpFileUpload extends FileUpload {
  private readonly http = inject(HttpClient);
  readonly available = true;

  override attach(file: File, buildingId: string) {
    if (!validDamagePhoto(file)) return throwError(() => gatewayError(400));
    return this.http
      .post<PhotoUploadResponse>(
        endpoint('/uploads/presigned'),
        { buildingId, purpose: 'DAMAGE_REPORT', contentType: file.type, sizeBytes: file.size },
        { context: new HttpContext().set(inlineHttpErrors, true) },
      )
      .pipe(
        switchMap(({ uploadUrl, photoUrl, headers }) => {
          if (!/^https?:\/\//i.test(uploadUrl)) return throwError(() => gatewayError(502));
          return this.http
            .put(uploadUrl, file, { headers, responseType: 'text' })
            .pipe(map(() => photoUrl));
        }),
      );
  }
}
