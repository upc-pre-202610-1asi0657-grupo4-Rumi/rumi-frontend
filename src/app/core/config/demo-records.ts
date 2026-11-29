import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class DemoRecords {
  private readonly memory = new Map<string, string>();

  read<T>(key: string, fallback: T): T {
    let raw = this.memory.get(key);
    try {
      raw = localStorage.getItem('rumi.demo.' + key) ?? raw;
    } catch {
      // Demo records can still work within a tab.
    }
    try {
      return raw === undefined ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  }

  write<T>(key: string, data: T): void {
    const raw = JSON.stringify(data);
    this.memory.set(key, raw);
    try {
      localStorage.setItem('rumi.demo.' + key, raw);
    } catch {
      // Storage may be blocked.
    }
  }

  membership(userId: string): string[] {
    return this.read<string[]>('membership.' + userId, []);
  }

  assign(userId: string, buildingId: string): void {
    this.write('membership.' + userId, [...new Set([...this.membership(userId), buildingId])]);
  }
}
