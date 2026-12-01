import type { DemoLoginOption } from '../app/core/auth/demo-access';
import { firebase, firebaseVapidKey } from './firebase-web';

export const environment = {
  firebase,
  firebaseVapidKey,
  useMocks: true,
  apiBaseUrl: '/api/v1',
  demoAccounts: [] as readonly DemoLoginOption[],
};
