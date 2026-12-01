import { describe, it, expect } from 'vitest';
import { rankQueue } from './rank';
import type { BacklogItem } from './types';

const NOW = new Date('2026-12-01T12:00:00Z');

const item = (over: Partial<BacklogItem>): BacklogItem => ({
  id: 'x',
  title: 'x',
  source: 'todo',
  status: 'open',
  tags: [],
  urgency: 'medium',
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-30T00:00:00Z',
  ...over,
});

describe('rankQueue', () => {
  it('ranks overdue items above items due far in the future', () => {
    const ranked = rankQueue([
      item({ id: 'future', dueDate: '2026-12-20' }),
      item({ id: 'overdue', dueDate: '2026-11-25' }),
    ], NOW);
    expect(ranked[0].item.id).toBe('overdue');
  });

  it('ranks higher explicit priority above lower priority', () => {
    const ranked = rankQueue([
      item({ id: 'low', priority: 1 }),
      item({ id: 'high', priority: 9 }),
    ], NOW);
    expect(ranked[0].item.id).toBe('high');
  });

  it('ranks smaller effort above larger effort', () => {
    const ranked = rankQueue([
      item({ id: 'big', effortMinutes: 240 }),
      item({ id: 'small', effortMinutes: 15 }),
    ], NOW);
    expect(ranked[0].item.id).toBe('small');
  });

  it('ranks recently updated items above stale ones', () => {
    const ranked = rankQueue([
      item({ id: 'stale', updatedAt: '2026-10-01T00:00:00Z' }),
      item({ id: 'fresh', updatedAt: '2026-11-30T00:00:00Z' }),
    ], NOW);
    expect(ranked[0].item.id).toBe('fresh');
  });

  it('returns a human-readable reason per item', () => {
    const ranked = rankQueue([item({ id: 'a', dueDate: '2026-11-25' })], NOW);
    expect(ranked[0].reason).toBeTruthy();
    expect(typeof ranked[0].reason).toBe('string');
  });
});
