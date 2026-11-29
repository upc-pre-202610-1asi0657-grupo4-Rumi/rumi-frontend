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
      {
        path: 'profile',
        title: 'profile.title',
        loadComponent: () =>
          import('../../contexts/iam/presentation/resident-profile').then((m) => m.ResidentProfile),
      },
      {
        path: 'new',
        title: 'buildings.new',
        loadComponent: () =>
          import('../../contexts/building-management/presentation/building-create').then(
            (m) => m.BuildingCreate,
          ),
      },
      {
        path: ':buildingId/billing/result',
        title: 'billing.result',
        canActivate: [buildingMemberGuard],
        loadComponent: () =>
          import('../../contexts/billing/presentation/billing-result').then((m) => m.BillingResult),
      },
      {
        path: 'billing/result',
        title: 'billing.result',
        loadComponent: () =>
          import('../../contexts/billing/presentation/billing-result').then((m) => m.BillingResult),
      },
      {
        path: ':buildingId/alerts/:alertId',
        title: 'alerts.details',
        canActivate: [buildingMemberGuard],
        data: { manage: true },
        loadComponent: () => import('../alerts-page').then((m) => m.AlertsPage),
      },
      {
        path: ':buildingId/alerts',
        title: 'alerts.title',
        canActivate: [buildingMemberGuard],
        data: { manage: true },
        loadComponent: () => import('../alerts-page').then((m) => m.AlertsPage),
      },
      {
        path: ':buildingId/invitations',
        title: 'invites.title',
        canActivate: [buildingMemberGuard],
        loadComponent: () =>
          import('../../contexts/building-management/presentation/invitations-page').then(
            (m) => m.InvitationsPage,
          ),
      },
      {
        path: ':buildingId/billing',
        title: 'billing.title',
        canActivate: [buildingMemberGuard],
        loadComponent: () =>
          import('../../contexts/billing/presentation/billing-page').then((m) => m.BillingPage),
      },
      {
        path: ':buildingId/settings',
        title: 'buildings.settingsTitle',
        canActivate: [buildingMemberGuard],
        loadComponent: () =>
          import('../../contexts/building-management/presentation/building-settings').then(
            (m) => m.BuildingSettings,
          ),
      },
      {
        path: ':buildingId/evacuation',
        title: 'safety.plan',
        canActivate: [buildingMemberGuard],
        data: { manage: true },
        loadComponent: () =>
          import('../../contexts/safety/presentation/evacuation-page').then(
            (m) => m.EvacuationPage,
          ),
      },
      {
        path: ':buildingId/checklist',
        title: 'safety.results',
        canActivate: [buildingMemberGuard],
        data: { manage: true },
        loadComponent: () =>
          import('../../contexts/safety/presentation/checklist-page').then((m) => m.ChecklistPage),
      },
      {
        path: ':buildingId/seismic',
        title: 'seismic.title',
        canActivate: [buildingMemberGuard],
        loadComponent: () =>
          import('../../contexts/seismic/presentation/seismic-page').then((m) => m.SeismicPage),
      },
      {
        path: ':buildingId/maintenance',
        title: 'maintenance.title',
        canActivate: [buildingMemberGuard],
        loadComponent: () =>
          import('../../contexts/maintenance/presentation/maintenance-page').then(
            (m) => m.MaintenancePage,
          ),
      },
      {
        path: ':buildingId',
        canActivate: [buildingMemberGuard],
        data: { manage: true },
        loadComponent: () => import('../overview-page').then((m) => m.OverviewPage),
      },
    ],
  },
];
