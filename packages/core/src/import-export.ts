import type { BacklogItem, Queue } from './types';
import { mergeQueue } from './merge';

export interface ExportEnvelope {
  version: 1;
  exportedAt: string;
  items: BacklogItem[];
}

export function exportQueue(items: BacklogItem[], now: Date = new Date()): ExportEnvelope {
  const queue = mergeQueue(items, now);
  return { version: 1, exportedAt: queue.generatedAt, items: queue.items };
}

export function serializeQueue(items: BacklogItem[], now?: Date): string {
  return JSON.stringify(exportQueue(items, now), null, 2);
}

export function parseQueue(raw: string): BacklogItem[] {
  const data = JSON.parse(raw);
  // Accept either a bare array, a Queue shape, or an ExportEnvelope
  const arr = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : null;
  if (!arr) throw new Error('Unrecognized queue JSON: expected an array or an object with an items array');
  return (arr as unknown[]).filter((i): i is BacklogItem => !!i && typeof i === 'object' && typeof (i as Record<string, unknown>).id === 'string' && typeof (i as Record<string, unknown>).title === 'string');
}

export function importQueue(raw: string, existing: BacklogItem[] = []): BacklogItem[] {
  const imported = parseQueue(raw);
  return mergeQueue([...existing, ...imported]).items;
}
