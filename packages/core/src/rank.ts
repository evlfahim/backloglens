import type { BacklogItem } from './types';

export interface RankedItem {
  item: BacklogItem;
  score: number;
  reason: string;
}

const URGENCY_WEIGHT: Record<BacklogItem['urgency'], number> = {
  critical: 40,
  high: 30,
  medium: 15,
  low: 5,
};

const DAY_MS = 24 * 60 * 60 * 1000;

function daysBetween(a: Date, b: Date): number {
  return Math.floor((b.getTime() - a.getTime()) / DAY_MS);
}

function dueScore(item: BacklogItem, now: Date): { score: number; label: string | null } {
  if (!item.dueDate) return { score: 0, label: null };
  const due = new Date(item.dueDate);
  if (isNaN(due.getTime())) return { score: 0, label: null };
  const days = daysBetween(now, due); // negative = overdue
  if (days < 0) return { score: 60 + Math.min(40, -days * 5), label: `${-days} day(s) overdue` };
  if (days === 0) return { score: 45, label: 'due today' };
  if (days <= 3) return { score: 30 - days * 5, label: `due in ${days} day(s)` };
  if (days <= 7) return { score: 10, label: `due in ${days} days` };
  return { score: 0, label: null };
}

function effortScore(item: BacklogItem): { score: number; label: string | null } {
  if (item.effortMinutes === undefined) return { score: 0, label: null };
  const score = Math.max(0, 40 - item.effortMinutes / 10);
  return { score, label: `small effort (${item.effortMinutes}m)` };
}

function recencyScore(item: BacklogItem, now: Date): { score: number; label: string | null } {
  const updated = new Date(item.updatedAt);
  if (isNaN(updated.getTime())) return { score: 0, label: null };
  const days = daysBetween(updated, now);
  const score = Math.max(0, 30 - days * 3);
  if (days <= 1) return { score, label: 'recently updated' };
  return { score, label: null };
}

function priorityScore(item: BacklogItem): { score: number; label: string | null } {
  if (item.priority === undefined) return { score: 0, label: null };
  return { score: item.priority * 5, label: `explicit priority ${item.priority}` };
}

export function rankQueue(items: BacklogItem[], now: Date = new Date()): RankedItem[] {
  return items
    .map((item) => {
      const due = dueScore(item, now);
      const effort = effortScore(item);
      const recency = recencyScore(item, now);
      const priority = priorityScore(item);
      const urgency = { score: URGENCY_WEIGHT[item.urgency] ?? 0, label: `${item.urgency} urgency` };
      const score = due.score + effort.score + recency.score + priority.score + urgency.score;

      const parts: string[] = [];
      if (due.label) parts.push(due.label);
      if (priority.label) parts.push(priority.label);
      if (effort.label) parts.push(effort.label);
      if (recency.label) parts.push(recency.label);
      parts.push(urgency.label);
      const reason = parts.join('; ');

      return { item, score, reason };
    })
    .sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));
}
