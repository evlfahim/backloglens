import type { BacklogItem, Urgency } from './types';

export interface NoteInput {
  path: string;
  content: string;
}

const VALID_URGENCY: Urgency[] = ['low', 'medium', 'high', 'critical'];

function parseFrontmatter(content: string): { frontmatter: Record<string, string>; body: string } {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { frontmatter: {}, body: content };
  const frontmatter: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (m) frontmatter[m[1].toLowerCase()] = m[2].trim();
  }
  return { frontmatter, body: match[2].trim() };
}

function parseTags(raw: string | undefined): string[] {
  if (!raw) return [];
  const cleaned = raw.replace(/^\[|\]$/g, '');
  return cleaned.split(/[,\s]+/).map(t => t.replace(/^#/, '').trim().toLowerCase()).filter(Boolean);
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'note';
}

export function noteToItem(input: NoteInput, now: Date = new Date()): BacklogItem {
  const { frontmatter, body } = parseFrontmatter(input.content);
  const fileName = input.path.split(/[\\/]/).pop()?.replace(/\.md$/i, '') ?? 'note';
  const title = frontmatter.title?.replace(/^["']|["']$/g, '') || fileName;
  const urgencyRaw = (frontmatter.urgency ?? 'medium').toLowerCase() as Urgency;
  const urgency = VALID_URGENCY.includes(urgencyRaw) ? urgencyRaw : 'medium';
  const effort = frontmatter.effort ? parseInt(frontmatter.effort, 10) : undefined;
  const priority = frontmatter.priority ? parseInt(frontmatter.priority, 10) : undefined;
  const dueDate = frontmatter.due || frontmatter.due_date || undefined;
  const tags = Array.from(new Set(parseTags(frontmatter.tags))).sort();
  const context = body || undefined;
  const nowIso = now.toISOString();
  return {
    id: `note:${slugify(input.path)}`,
    title,
    source: 'note',
    status: 'open',
    dueDate: dueDate && !isNaN(new Date(dueDate).getTime()) ? new Date(dueDate).toISOString() : undefined,
    tags,
    urgency,
    effortMinutes: effort !== undefined && !isNaN(effort) ? effort : undefined,
    priority: priority !== undefined && !isNaN(priority) ? priority : undefined,
    context,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function notesToItems(notes: NoteInput[], now: Date = new Date()): BacklogItem[] {
  return notes.map(n => noteToItem(n, now));
}
