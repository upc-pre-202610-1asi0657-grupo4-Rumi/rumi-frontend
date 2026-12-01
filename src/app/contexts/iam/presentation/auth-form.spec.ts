import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { authProviders } from '../../../core/auth/auth-providers';
import { AuthForm, AuthMode } from './auth-form';

function render(mode: AuthMode) {
  TestBed.configureTestingModule({
    providers: [
      ...authProviders,
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
      provideTranslateService(),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { data: { mode }, queryParamMap: convertToParamMap({}) } },
      },
    ],
  });
  const fixture = TestBed.createComponent(AuthForm);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('production demo login', () => {
  it.runIf(!environment.useMocks)(
    'selects an account and signs in through IAM with the password entered by the user',
    () => {
      const host = render('login');
      const http = TestBed.inject(HttpTestingController);
      const buttons = host.querySelectorAll<HTMLButtonElement>('.demo-actions button');
      const email = host.querySelector<HTMLInputElement>('input[formControlName="email"]')!;
      const password = host.querySelector<HTMLInputElement>('input[formControlName="password"]')!;

      expect(buttons).toHaveLength(5);
      buttons[0].click();
      expect(email.value).toBe('admin.miraflores@rumi.pe');

      password.value = 'PreviouslyEntered!';
      password.dispatchEvent(new Event('input', { bubbles: true }));
      buttons[3].click();

      expect(email.value).toBe('admin@rumi.pe');
      expect(password.value).toBe('');
      expect(document.activeElement).toBe(password);
      http.expectNone('/api/v1/authentication/sign-in');

      password.value = 'EnteredForThisTest!';
      password.dispatchEvent(new Event('input', { bubbles: true }));
      host
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      const request = http.expectOne({ method: 'POST', url: '/api/v1/authentication/sign-in' });
      expect(request.request.body).toEqual({
        email: 'admin@rumi.pe',
        password: 'EnteredForThisTest!',
      });
      request.flush({ status: 401 }, { status: 401, statusText: 'Unauthorized' });
      http.verify();
    },
  );

  it('hides the panel in password recovery', () => {
    expect(render('forgot').querySelector('.demo-accounts')).toBeNull();
  });
});
