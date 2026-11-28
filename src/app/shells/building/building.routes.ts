import { Routes } from '@angular/router';
import { buildingMemberGuard, firstBuildingGuard } from '../../core/guards/auth-guards';
import { RoleHome } from '../role-home';
import { RoleLayout } from '../role-layout';

export const buildingRoutes: Routes = [
  {
    path: '',
    component: RoleLayout,
    data: { role: 'ADMINISTRATOR' },
    title: 'roles.building.title',
    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [firstBuildingGuard('ADMINISTRATOR')],
        component: RoleHome,
      },
      { path: ':buildingId', canActivate: [buildingMemberGuard], component: RoleHome },
    ],
  },
];
