import { describe, it, expect } from 'vitest';
import { noteToItem, notesToItems } from './notes';
import { mergeQueue } from './merge';
import type { BacklogItem } from './types';

const NOW = new Date('2026-12-01T12:00:00Z');

describe('note adapter', () => {
  it('parses frontmatter into a note item', () => {
    const item = noteToItem({
      path: 'inbox/call-bob.md',
      content: '---\ntitle: Call Bob\ntags: [urgent, follow-up]\ndue: 2026-12-05\nurgency: high\neffort: 30\npriority: 7\n---\nDiscuss the Q4 plan.',
    }, NOW);
    expect(item.source).toBe('note');
    expect(item.title).toBe('Call Bob');
    expect(item.tags).toEqual(['follow-up', 'urgent']);
    expect(item.urgency).toBe('high');
    expect(item.effortMinutes).toBe(30);
    expect(item.priority).toBe(7);
    expect(item.dueDate).toBeDefined();
    expect(item.context).toBe('Discuss the Q4 plan.');
    expect(item.id).toMatch(/^note:/);
  });

  it('falls back to filename and defaults without frontmatter', () => {
    const item = noteToItem({ path: 'a/b/todo-thing.md', content: 'just a body' }, NOW);
    expect(item.title).toBe('todo-thing');
    expect(item.urgency).toBe('medium');
    expect(item.tags).toEqual([]);
    expect(item.context).toBe('just a body');
  });

  it('merges notes with issues/todos into one queue', () => {
    const note = noteToItem({ path: 'n.md', content: '---\ntitle: Note task\n---\nbody' }, NOW);
    const issue: BacklogItem = {
      id: 'i1', title: 'Issue task', source: 'issue', status: 'open', tags: [], urgency: 'high',
      createdAt: NOW.toISOString(), updatedAt: NOW.toISOString(),
    };
    const queue = mergeQueue([note, issue], NOW);
    expect(queue.items).toHaveLength(2);
    expect(queue.items.map(i => i.source).sort()).toEqual(['issue', 'note']);
  });

  it('notesToItems maps a batch', () => {
    const items = notesToItems([
      { path: 'a.md', content: '---\ntitle: A\n---\n' },
      { path: 'b.md', content: 'plain' },
    ], NOW);
    expect(items).toHaveLength(2);
    expect(items[1].title).toBe('b');
  });

  it('ignores invalid due dates and urgency', () => {
    const item = noteToItem({ path: 'x.md', content: '---\ntitle: X\ndue: not-a-date\nurgency: bogus\n---\n' }, NOW);
    expect(item.dueDate).toBeUndefined();
    expect(item.urgency).toBe('medium');
  });
});
