import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideTranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { confirmDecision } from './decision-dialog';

describe('confirmDecision', () => {
  it('emits only when the affirmative button is clicked', async () => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    const dialog = TestBed.inject(MatDialog);
    const data = { title: 'title', description: 'description' };

    const dismissed = firstValueFrom(confirmDecision(dialog, data), { defaultValue: null });
    document.querySelector<HTMLButtonElement>('mat-dialog-actions button')!.click();
    expect(await dismissed).toBeNull();

    const confirmed = firstValueFrom(confirmDecision(dialog, data));
    document.querySelector<HTMLButtonElement>('mat-dialog-actions button:last-child')!.click();
    expect(await confirmed).toBe('');
  });
});
