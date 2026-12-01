import type { BacklogItem } from './types';

export function snoozeItem(item: BacklogItem, until: string, reason?: string): BacklogItem {
  const untilDate = new Date(until);
  if (isNaN(untilDate.getTime())) throw new Error(`Invalid snooze return date: ${until}`);
  return {
    ...item,
    status: 'snoozed',
    snoozedUntil: untilDate.toISOString(),
    snoozeReason: reason?.trim() || undefined,
    updatedAt: new Date().toISOString(),
  };
}

export function unsnoozeItem(item: BacklogItem): BacklogItem {
  const { snoozedUntil, snoozeReason, ...rest } = item;
  return { ...rest, status: 'open', updatedAt: new Date().toISOString() };
}

export function isActiveItem(item: BacklogItem, now: Date = new Date()): boolean {
  if (item.status === 'done') return false;
  if (item.status === 'snoozed') {
    if (!item.snoozedUntil) return false;
    return new Date(item.snoozedUntil).getTime() <= now.getTime();
  }
  return true;
}

export function activeQueue(items: BacklogItem[], now: Date = new Date()): BacklogItem[] {
  return items.filter((i) => isActiveItem(i, now));
}
