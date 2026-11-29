import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class RecentBuildingRegistration {
  private latest: { id: string; until: number } | null = null;

  remember(id: string): void {
    this.latest = { id, until: Date.now() + 60_000 };
  }

  takeRetryFor(id: string): boolean {
    if (this.latest?.id !== id || this.latest.until <= Date.now()) return false;
    this.latest = null;
    return true;
  }
}
