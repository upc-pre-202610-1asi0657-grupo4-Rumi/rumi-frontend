import { Provider } from '@angular/core';
import { AuthProvider } from '../../contexts/iam/application/auth-provider';
import { HttpAuthProvider } from '../../contexts/iam/infrastructure/http-auth-provider';

export const authProviders: Provider[] = [{ provide: AuthProvider, useClass: HttpAuthProvider }];
