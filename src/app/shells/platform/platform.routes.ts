import { Routes } from '@angular/router';
import { RoleLayout } from '../role-layout';

const sectionPage = () =>
  import('../../contexts/platform-administration/presentation/platform-page').then(
    (m) => m.PlatformPage,
  );

export const platformRoutes: Routes = [
  {
    path: '',
    component: RoleLayout,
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
