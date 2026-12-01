import type { BacklogItem, Queue } from './types';

export function normalizeItem(raw: BacklogItem): BacklogItem {
  const tags = Array.from(new Set((raw.tags ?? []).map(t => t.trim().toLowerCase()).filter(Boolean))).sort();
  return {
    ...raw,
    id: raw.id.trim(),
    title: raw.title.trim(),
    tags,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    dependencies: raw.dependencies ? [...new Set(raw.dependencies)] : undefined,
  };
}

export function mergeQueue(items: BacklogItem[], now: Date = new Date()): Queue {
  const seen = new Set<string>();
  const normalized: BacklogItem[] = [];
  for (const raw of items) {
    if (!raw || !raw.id || !raw.title) continue;
    const n = normalizeItem(raw);
    if (seen.has(n.id)) {
      // later duplicate wins, keep latest updatedAt
      const idx = normalized.findIndex(i => i.id === n.id);
      if (new Date(n.updatedAt) >= new Date(normalized[idx].updatedAt)) normalized[idx] = n;
      continue;
    }
    seen.add(n.id);
    normalized.push(n);
  }
  return { items: normalized, generatedAt: now.toISOString() };
}
