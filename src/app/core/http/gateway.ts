import { HttpContextToken, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export const inlineHttpErrors = new HttpContextToken(() => false);

export function endpoint(path: string): string {
  return environment.apiBaseUrl + path;
}

export function gatewayError(status: number): HttpErrorResponse {
  return new HttpErrorResponse({ status });
}
