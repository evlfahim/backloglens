import { describe, it, expect } from 'vitest';
import { exportQueue, serializeQueue, parseQueue, importQueue } from './import-export';
import type { BacklogItem } from './types';

const item = (over: Partial<BacklogItem>): BacklogItem => ({
  id: 'x', title: 'x', source: 'todo', status: 'open', tags: [],
  urgency: 'medium', createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z',
  ...over,
});

describe('import/export', () => {
  it('round-trips items through JSON', () => {
    const items = [item({ id: 'a', title: 'A', tags: ['b', 'a'] }), item({ id: 'b', source: 'issue', title: 'B' })];
    const json = serializeQueue(items, new Date('2026-12-01T00:00:00Z'));
    const parsed = parseQueue(json);
    expect(parsed).toHaveLength(2);
    expect(parsed.find(i => i.id === 'a')?.tags).toEqual(['a', 'b']);
  });

  it('exportQueue produces versioned envelope', () => {
    const env = exportQueue([item({ id: 'a' })]);
    expect(env.version).toBe(1);
    expect(env.items).toHaveLength(1);
    expect(env.exportedAt).toBeTruthy();
  });

  it('parseQueue accepts bare arrays and Queue shapes', () => {
    expect(parseQueue(JSON.stringify([item({ id: 'a' })]))).toHaveLength(1);
    expect(parseQueue(JSON.stringify({ items: [item({ id: 'a' })], generatedAt: 'x' }))).toHaveLength(1);
  });

  it('parseQueue rejects garbage', () => {
    expect(() => parseQueue('{"foo":1}')).toThrow();
  });

  it('importQueue merges with existing items, deduping by id', () => {
    const existing = [item({ id: 'a', title: 'old', updatedAt: '2026-12-01T00:00:00Z' })];
    const imported = [item({ id: 'a', title: 'new', updatedAt: '2026-12-02T00:00:00Z' }), item({ id: 'b', title: 'B' })];
    const merged = importQueue(JSON.stringify(imported), existing);
    expect(merged).toHaveLength(2);
    expect(merged.find(i => i.id === 'a')?.title).toBe('new');
  });
});
