import { Injectable } from '@angular/core';
import { of, throwError } from 'rxjs';
import { gatewayError } from '../../../core/http/gateway';
import { PlatformGateway } from '../application/platform-gateway';

@Injectable({ providedIn: 'root' })
export class PendingPlatformGateway extends PlatformGateway {
  readonly available = false;
  override snapshot() {
    return of(null);
  }
  override support() {
    return of(null);
  }
  override change() {
    return throwError(() => gatewayError(501));
  }
  override openSupport() {
    return throwError(() => gatewayError(501));
  }
  override closeSupport() {
    return throwError(() => gatewayError(501));
  }
}
