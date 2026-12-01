import { describe, it, expect } from 'vitest';
import { mergeQueue } from './merge';
import type { BacklogItem } from './types';

const item = (over: Partial<BacklogItem>): BacklogItem => ({
  id: 'x',
  title: 'x',
  source: 'todo',
  status: 'open',
  tags: [],
  urgency: 'medium',
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  ...over,
});

describe('mergeQueue', () => {
  it('merges issues, todos and notes into one queue', () => {
    const queue = mergeQueue([
      item({ id: 'i1', source: 'issue', title: 'Fix bug' }),
      item({ id: 't1', source: 'todo', title: 'Buy milk' }),
      item({ id: 'n1', source: 'note', title: 'Idea' }),
    ]);
    expect(queue.items).toHaveLength(3);
    expect(queue.items.map(i => i.source).sort()).toEqual(['issue', 'note', 'todo']);
  });
});
