import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import type { BacklogItem } from './types';

export interface StorageAdapter {
  load(): BacklogItem[];
  save(items: BacklogItem[]): void;
}

export class JsonFileStorage implements StorageAdapter {
  constructor(public readonly filePath: string) {}

  load(): BacklogItem[] {
    if (!existsSync(this.filePath)) return [];
    try {
      const raw = JSON.parse(readFileSync(this.filePath, 'utf8'));
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  save(items: BacklogItem[]): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    const tmp = join(dirname(this.filePath), `.tmp-${process.pid}-${Date.now()}`);
    writeFileSync(tmp, JSON.stringify(items, null, 2));
    // atomic-ish replace
    renameSync(tmp, this.filePath);
  }
}

export function defaultDataFile(): string {
  return join(homedir(), '.backloglens', 'items.json');
}
