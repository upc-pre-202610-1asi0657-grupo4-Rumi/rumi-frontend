import { inject, Injectable, Injector } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

interface NotificationAction {
  label: string;
  run: () => void;
}

@Injectable({ providedIn: 'root' })
export class Notifications {
  private readonly injector = inject(Injector);
  private readonly translate = inject(TranslateService);

  show(key: string, params?: Record<string, string | number>, action?: NotificationAction): void {
    void import('@angular/material/snack-bar')
      .then(({ MatSnackBar }) => {
        const toast = this.injector
          .get(MatSnackBar)
          .open(
            this.translate.instant(key, params),
            this.translate.instant(action?.label ?? 'common.close'),
            {
              duration: 6000,
              horizontalPosition: 'end',
              verticalPosition: 'bottom',
              politeness: 'polite',
            },
          );
        if (action) toast.onAction().subscribe(action.run);
      })
      .catch(() => undefined);
  }
}
