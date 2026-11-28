import { environment } from '../../../../environments/environment';

const base = environment.apiBaseUrl;

export const authEndpoints = {
  signIn: base + '/authentication/sign-in',
  registerAdministrator: base + '/authentication/sign-up',
  registerResident: base + '/authentication/resident-sign-up',
  forgotPassword: base + '/authentication/forgot-password',
  resetPassword: base + '/authentication/reset-password',
  reissueToken: base + '/users/me/token',
};
