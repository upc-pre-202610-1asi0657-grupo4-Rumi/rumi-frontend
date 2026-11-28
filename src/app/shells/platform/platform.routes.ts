import { Routes } from '@angular/router';
import { RoleHome } from '../role-home';
import { RoleLayout } from '../role-layout';

export const platformRoutes: Routes = [
  {
    path: '',
    component: RoleLayout,
    data: { role: 'PLATFORM_ADMIN' },
    title: 'roles.platform.title',
    children: [{ path: '', pathMatch: 'full', component: RoleHome }],
  },
];
