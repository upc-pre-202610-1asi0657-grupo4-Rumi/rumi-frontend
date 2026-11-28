import { Routes } from '@angular/router';
import { buildingMemberGuard, firstBuildingGuard } from '../../core/guards/auth-guards';
import { RoleHome } from '../role-home';
import { RoleLayout } from '../role-layout';

export const residentRoutes: Routes = [
  {
    path: '',
    component: RoleLayout,
    data: { role: 'RESIDENT' },
    title: 'roles.resident.title',
    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [firstBuildingGuard('RESIDENT')],
        component: RoleHome,
      },
      { path: ':buildingId', canActivate: [buildingMemberGuard], component: RoleHome },
    ],
  },
];
