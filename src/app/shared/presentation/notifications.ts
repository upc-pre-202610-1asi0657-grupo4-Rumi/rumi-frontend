import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslateService } from '@ngx-translate/core';

@Injectable({ providedIn: 'root' })
export class Notifications {
  private readonly snackBar = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);

  show(key: string, params?: Record<string, string | number>): void {
    this.snackBar.open(
      this.translate.instant(key, params),
      this.translate.instant('common.close'),
      {
        duration: 5000,
        horizontalPosition: 'end',
        verticalPosition: 'bottom',
      },
    );
  }
}
