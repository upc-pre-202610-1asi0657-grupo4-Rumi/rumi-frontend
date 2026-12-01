import type { DemoLoginOption } from '../app/core/auth/demo-access';
import { firebase, firebaseVapidKey } from './firebase-web';

export const environment = {
  firebase,
  firebaseVapidKey,
  useMocks: false,
  apiBaseUrl: '/api/v1',
  demoAccounts: [
    { id: 'administrator', email: 'admin.miraflores@rumi.pe', label: 'demo.administrator' },
    { id: 'resident', email: 'residente.miraflores@rumi.pe', label: 'demo.resident' },
    { id: 'new-resident', email: 'residente.nuevo@rumi.pe', label: 'demo.newResident' },
    { id: 'platform-admin', email: 'admin@rumi.pe', label: 'demo.platform' },
    { id: 'platform-support', email: 'soporte@rumi.pe', label: 'demo.platformSupport' },
  ] as readonly DemoLoginOption[],
};
