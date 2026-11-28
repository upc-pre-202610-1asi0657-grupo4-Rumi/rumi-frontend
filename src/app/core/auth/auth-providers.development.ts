import { Provider } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthProvider } from '../../contexts/iam/application/auth-provider';
import { HttpAuthProvider } from '../../contexts/iam/infrastructure/http-auth-provider';
import { MockAuthProvider } from '../../contexts/iam/infrastructure/mock-auth-provider';
import { DemoAccess } from './demo-access';

export const authProviders: Provider[] = environment.useMocks
  ? [
      MockAuthProvider,
      { provide: AuthProvider, useExisting: MockAuthProvider },
      { provide: DemoAccess, useExisting: MockAuthProvider },
    ]
  : [{ provide: AuthProvider, useClass: HttpAuthProvider }];
