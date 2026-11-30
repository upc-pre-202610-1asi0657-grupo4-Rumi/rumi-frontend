import { Routes } from '@angular/router';
import { RoleLayout } from '../role-layout';
import { environment } from '../../../environments/environment';
import {
  platformIam,
  PlatformGateway,
} from '../../contexts/platform-administration/application/platform-gateway';
import { MockPlatformGateway } from '../../contexts/platform-administration/infrastructure/mock-platform-gateway';
import { HttpPlatformGateway } from '../../contexts/platform-administration/infrastructure/http-platform-gateway';

const sectionPage = () =>
  import('../../contexts/platform-administration/presentation/platform-page').then(
    (m) => m.PlatformPage,
  );

export const platformRoutes: Routes = [
  {
    path: '',
    component: RoleLayout,
    providers: [
      { provide: PlatformGateway, useClass: MockPlatformGateway },
      ...(environment.useMocks ? [] : [{ provide: platformIam, useExisting: HttpPlatformGateway }]),
    ],
    data: { role: 'PLATFORM_ADMIN' },
    title: 'roles.platform.title',
    children: [
      { path: '', pathMatch: 'full', data: { section: 'overview' }, loadComponent: sectionPage },
      ...['users', 'subscriptions', 'buildings', 'audit', 'communications', 'support'].map(
        (section) => ({
          path: section,
          title: 'platform.' + section,
          data: { section },
          loadComponent: sectionPage,
        }),
      ),
    ],
  },
];
