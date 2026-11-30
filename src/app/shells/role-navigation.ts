import { isPlatformRole, Role, roleHome } from '../contexts/iam/domain/auth';

const section = {
  overview: { label: 'common.overview', icon: 'M3 11.5 12 4l9 7.5M5 10v10h14V10m-9 10v-6h4v6' },
  settings: {
    label: 'buildings.settingsTitle',
    icon: 'M5 21V4h14v17m-8 0v-5h2v5M8 8h1m6 0h1M8 12h1m6 0h1',
  },
  alerts: {
    label: 'alerts.title',
    icon: 'M12 4a5 5 0 0 0-5 5v5l-2 3h14l-2-3V9a5 5 0 0 0-5-5m-2 16h4',
  },
  invitations: { label: 'invites.title', icon: 'M3 5h18v14H3zm0 0 9 8 9-8' },
  billing: { label: 'billing.title', icon: 'M5 4h14v16H5zm3 4h8m-8 4h8m-8 4h4' },
  seismic: { label: 'seismic.title', icon: 'M2 12h4l3-6 4 12 3-6h6' },
  evacuation: { label: 'safety.plan', icon: 'M4 19h6V5h10m-4-4 4 4-4 4m2 7h3m-3-4h3' },
  checklist: {
    label: 'safety.checklist',
    icon: 'm3 7 2 2 4-4m2 2h10M3 14l2 2 4-4m2 2h10m-10 5h10',
  },
  maintenance: { label: 'maintenance.title', icon: 'M5 5h14v14H5zm7 3v8m-4-4h8' },
  report: { label: 'maintenance.report', icon: 'M5 5h14v14H5zm7 3v8m-4-4h8' },
  profile: {
    label: 'profile.title',
    icon: 'M9 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0m-4 12v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2',
  },
  buildings: { label: 'platform.buildings', icon: 'M4 21V7h7v14m0 0V3h9v18' },
  users: {
    label: 'platform.users',
    icon: 'M8 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M4 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2',
  },
  subscriptions: { label: 'platform.subscriptions', icon: 'M4 5h16v14H4zm0 4h16m-13 6h4' },
  audit: { label: 'platform.audit', icon: 'M4 5h16v14H4zm4 4h8m-8 4h8' },
  communications: {
    label: 'platform.communications',
    icon: 'M3 5h18v14H3zm0 0 9 8 9-8',
  },
  support: {
    label: 'platform.support',
    icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18m-2-11a2 2 0 1 1 3 1.73L12 13m0 3v.1',
  },
};
type Section = keyof typeof section;
const platformMenu = [
  'users',
  'subscriptions',
  'buildings',
  'audit',
  'communications',
  'support',
] as const;
const menus: Record<Role, readonly Section[]> = {
  ADMINISTRATOR: [
    'settings',
    'alerts',
    'invitations',
    'evacuation',
    'checklist',
    'seismic',
    'maintenance',
    'billing',
  ],
  RESIDENT: ['alerts', 'checklist', 'evacuation', 'seismic', 'report', 'profile'],
  PLATFORM_ADMIN: platformMenu,
  PLATFORM_SUPPORT: platformMenu,
};

export function roleNavigation(role: Role, id: string | null) {
  const root = roleHome[role];
  const base = id ? [root, id] : [root];
  const items: readonly Section[] =
    id || isPlatformRole(role) ? menus[role] : role === 'RESIDENT' ? ['profile'] : [];
  return [
    { ...section.overview, path: base },
    ...items.map((key) => ({ ...section[key], path: [...base, key] })),
  ];
}
