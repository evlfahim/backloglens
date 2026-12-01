import { describe, it, expect } from 'vitest';
import { snoozeItem, unsnoozeItem, isActiveItem, activeQueue } from './snooze';
import type { BacklogItem } from './types';

const base: BacklogItem = {
  id: 'a', title: 'Task A', source: 'todo', status: 'open',
  tags: [], urgency: 'medium', createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z',
};

describe('snooze', () => {
  it('snoozes an item with return date and reason', () => {
    const s = snoozeItem(base, '2026-12-10', 'waiting on review');
    expect(s.status).toBe('snoozed');
    expect(s.snoozedUntil).toBeDefined();
    expect(s.snoozeReason).toBe('waiting on review');
  });

  it('rejects invalid return date', () => {
    expect(() => snoozeItem(base, 'not-a-date')).toThrow();
  });

  it('snoozed item leaves the active queue', () => {
    const now = new Date('2026-12-01T00:00:00Z');
    const s = snoozeItem({ ...base, id: 'b' }, '2026-12-10');
    expect(isActiveItem(s, now)).toBe(false);
    expect(activeQueue([base, s], now).map(i => i.id)).toEqual(['a']); // base is open
  });

  it('snoozed item re-enters after return date', () => {
    const now = new Date('2026-12-15T00:00:00Z');
    const s = snoozeItem(base, '2026-12-10');
    expect(isActiveItem(s, now)).toBe(true);
  });

  it('unsnooze restores open status', () => {
    const s = snoozeItem(base, '2026-12-10', 'later');
    const u = unsnoozeItem(s);
    expect(u.status).toBe('open');
    expect(u.snoozedUntil).toBeUndefined();
    expect(u.snoozeReason).toBeUndefined();
  });

  it('done items never active', () => {
    const d = { ...base, status: 'done' as const };
    expect(isActiveItem(d)).toBe(false);
  });
});
