import { registerLocaleData } from '@angular/common';
import esPe from '@angular/common/locales/es-PE';
import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/core/config/app.config';

registerLocaleData(esPe);
void bootstrapApplication(App, appConfig).catch((error: unknown) => console.error(error));
