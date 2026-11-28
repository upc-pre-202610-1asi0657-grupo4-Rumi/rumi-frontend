import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';

export type Language = 'es' | 'en';
const storageKey = 'rumi.language';
const dictionaries = {
  es: () => import('./locales/es.json').then(({ default: values }) => values),
  en: () => import('./locales/en.json').then(({ default: values }) => values),
};

function initialLanguage(): Language {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored === 'es' || stored === 'en') return stored;
  } catch {
    // Browser storage may be blocked.
  }
  return /^en(?:-|$)/i.test(navigator.language) ? 'en' : 'es';
}

@Injectable({ providedIn: 'root' })
export class Languages {
  private readonly translate = inject(TranslateService);
  private readonly document = inject(DOCUMENT);
  private readonly state = signal<Language>(initialLanguage());
  private readonly loaded = new Set<Language>();
  private request = 0;
  readonly current = this.state.asReadonly();
  readonly locale = () => (this.current() === 'es' ? 'es-PE' : 'en-US');

  async initialize(): Promise<void> {
    await this.load('es');
    await firstValueFrom(this.translate.setFallbackLang('es'));
    await this.use(this.current());
  }

  async use(language: Language): Promise<void> {
    const request = ++this.request;
    await this.load(language);
    if (request !== this.request) return;
    await firstValueFrom(this.translate.use(language));
    this.document.documentElement.lang = language;
    this.state.set(language);
    try {
      localStorage.setItem(storageKey, language);
    } catch {
      // The language switch also works without storage.
    }
  }

  private async load(language: Language): Promise<void> {
    if (this.loaded.has(language)) return;
    this.translate.setTranslation(language, await dictionaries[language]());
    this.loaded.add(language);
  }
}

@Injectable()
export class LocalizedTitle extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly translate = inject(TranslateService);
  private readonly languages = inject(Languages);
  private readonly key = signal('common.appName');

  constructor() {
    super();
    effect(() => {
      this.languages.current();
      this.title.setTitle(this.translate.instant(this.key()));
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.key.set(this.buildTitle(snapshot) ?? 'common.appName');
  }
}
