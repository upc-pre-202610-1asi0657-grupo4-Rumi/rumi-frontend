import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthForm } from '../../contexts/iam/presentation/auth-form';
import { LanguageSwitch } from '../../shared/presentation/language-switch';

@Component({
  selector: 'rumi-auth-page',
  imports: [AuthForm, LanguageSwitch, RouterLink, TranslatePipe],
  templateUrl: './auth-page.html',
  styleUrl: './auth-page.scss',
})
export class AuthPage {}
