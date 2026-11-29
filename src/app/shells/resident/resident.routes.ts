import { Routes } from '@angular/router';
import { buildingMemberGuard, firstBuildingGuard } from '../../core/guards/auth-guards';
import { RoleHome } from '../role-home';
import { RoleLayout } from '../role-layout';

const profile = () =>
  import('../../contexts/iam/presentation/resident-profile').then((m) => m.ResidentProfile);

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
      { path: 'profile', title: 'profile.title', loadComponent: profile },
      {
        path: ':buildingId/profile',
        title: 'profile.title',
        canActivate: [buildingMemberGuard],
        loadComponent: profile,
      },
      {
        path: ':buildingId/alerts/:alertId',
        title: 'alerts.details',
        canActivate: [buildingMemberGuard],
        loadComponent: () => import('../alerts-page').then((m) => m.AlertsPage),
      },
      {
        path: ':buildingId/alerts',
        title: 'alerts.title',
        canActivate: [buildingMemberGuard],
        loadComponent: () => import('../alerts-page').then((m) => m.AlertsPage),
      },
      {
        path: ':buildingId/checklist',
        title: 'safety.checklist',
        canActivate: [buildingMemberGuard],
        loadComponent: () =>
          import('../../contexts/safety/presentation/checklist-page').then((m) => m.ChecklistPage),
      },
      {
        path: ':buildingId/evacuation',
        title: 'safety.plan',
        canActivate: [buildingMemberGuard],
        loadComponent: () =>
          import('../../contexts/safety/presentation/evacuation-page').then(
            (m) => m.EvacuationPage,
          ),
      },
      {
        path: ':buildingId/report',
        title: 'maintenance.report',
        canActivate: [buildingMemberGuard],
        loadComponent: () =>
          import('../../contexts/maintenance/presentation/damage-report-page').then(
            (m) => m.DamageReportPage,
          ),
      },
      {
        path: ':buildingId/seismic',
        title: 'seismic.title',
        canActivate: [buildingMemberGuard],
        loadComponent: () =>
          import('../../contexts/seismic/presentation/seismic-page').then((m) => m.SeismicPage),
      },
      {
        path: ':buildingId',
        canActivate: [buildingMemberGuard],
        loadComponent: () => import('../overview-page').then((m) => m.OverviewPage),
      },
    ],
  },
];
