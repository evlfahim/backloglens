import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JsonFileStorage } from './storage';
import type { BacklogItem } from './types';

const item: BacklogItem = {
  id: 'a1', title: 'Test', source: 'todo', status: 'open', tags: [],
  urgency: 'medium', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
};

describe('JsonFileStorage', () => {
  let dir: string;
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'backloglens-')); });
  afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

  it('returns [] when file does not exist', () => {
    expect(new JsonFileStorage(join(dir, 'items.json')).load()).toEqual([]);
  });

  it('persists items across instances (simulates separate runs)', () => {
    const path = join(dir, 'items.json');
    new JsonFileStorage(path).save([item]);
    const loaded = new JsonFileStorage(path).load();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].id).toBe('a1');
  });

  it('creates parent directories', () => {
    const path = join(dir, 'nested', 'deep', 'items.json');
    new JsonFileStorage(path).save([item]);
    expect(existsSync(path)).toBe(true);
  });

  it('returns [] on corrupt file', () => {
    const path = join(dir, 'items.json');
    new JsonFileStorage(path).save([item]);
    writeFileSync(path, 'not json');
    expect(new JsonFileStorage(path).load()).toEqual([]);
  });
});
