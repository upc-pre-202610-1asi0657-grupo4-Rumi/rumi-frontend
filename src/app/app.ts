import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatProgressBar } from '@angular/material/progress-bar';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LoadingService } from './core/http/loading-service';

@Component({
  selector: 'rumi-root',
  imports: [RouterOutlet, RouterLink, TranslatePipe, MatProgressBar],
  templateUrl: './app.html',
  host: {
    '(window:online)': 'online.set(true)',
    '(window:offline)': 'online.set(false)',
  },
})
export class App {
  private readonly document = inject(DOCUMENT);
  protected readonly loading = inject(LoadingService);
  protected readonly online = signal(navigator.onLine);

  protected skip(event: Event): void {
    event.preventDefault();
    this.document.getElementById('main-content')?.focus();
  }
}
