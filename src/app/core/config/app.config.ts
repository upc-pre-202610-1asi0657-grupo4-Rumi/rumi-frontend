import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, TitleStrategy } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import {
  BrowserPushNotifications,
  PushNotifications,
} from '../../contexts/iam/application/push-notifications';
import { operationalProviders } from './operational-providers';
import { routes } from '../../app.routes';
import { authProviders } from '../auth/auth-providers';
import { apiInterceptor } from '../http/api-interceptor';
import { Languages, LocalizedTitle } from '../i18n/language';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([apiInterceptor])),
    provideTranslateService(),
    provideAppInitializer(() => inject(Languages).initialize()),
    { provide: TitleStrategy, useClass: LocalizedTitle },
    ...authProviders,
    ...operationalProviders,
    { provide: PushNotifications, useExisting: BrowserPushNotifications },
  ],
};
