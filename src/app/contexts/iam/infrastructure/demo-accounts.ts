import { Role } from '../domain/auth';

export const demoPassword = 'RumiDemo2026!';
export const demoBuildings = {
  '71fb9c9a-8a11-44b9-9a21-c6b8af31dde7': 'Edificio Miraflores',
  'de7dc5a8-f4b6-4d6d-affa-1b8ca4903845': 'Edificio San Isidro',
};
const [miraflores, sanIsidro] = Object.keys(demoBuildings);

export interface DemoAccount {
  id: string;
  email: string;
  role: Role;
  label: string;
  buildingIds: readonly string[];
}

export const demoAccounts: readonly DemoAccount[] = [
  {
    id: 'demo-admin',
    email: 'admin@rumi.test',
    role: 'ADMINISTRATOR',
    label: 'demo.administrator',
    buildingIds: [miraflores, sanIsidro],
  },
  {
    id: 'demo-resident',
    email: 'resident@rumi.test',
    role: 'RESIDENT',
    label: 'demo.resident',
    buildingIds: [miraflores],
  },
  {
    id: 'demo-new-resident',
    email: 'new-resident@rumi.test',
    role: 'RESIDENT',
    label: 'demo.newResident',
    buildingIds: [],
  },
  {
    id: 'demo-platform',
    email: 'platform@rumi.test',
    role: 'PLATFORM_ADMIN',
    label: 'demo.platform',
    buildingIds: [],
  },
  {
    id: 'demo-platform-support',
    email: 'platform-support@rumi.test',
    role: 'PLATFORM_SUPPORT',
    label: 'demo.platformSupport',
    buildingIds: [],
  },
];
