import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import en from './locales/en.json';
import es from './locales/es.json';

export type Language = 'es' | 'en';
const storageKey = 'rumi.language';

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
  readonly current = this.state.asReadonly();
  readonly locale = () => (this.current() === 'es' ? 'es-PE' : 'en-US');

  async initialize(): Promise<void> {
    this.translate.setTranslation('es', es);
    this.translate.setTranslation('en', en);
    await firstValueFrom(this.translate.setFallbackLang('es'));
    await this.use(this.current());
  }

  async use(language: Language): Promise<void> {
    await firstValueFrom(this.translate.use(language));
    this.document.documentElement.lang = language;
    this.state.set(language);
    try {
      localStorage.setItem(storageKey, language);
    } catch {
      // The language switch also works without storage.
    }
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
