#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import {
  mergeQueue, rankQueue, snoozeItem, unsnoozeItem, activeQueue,
  type BacklogItem, type ItemSource, type Urgency,
} from '@backloglens/core';

const DATA_FILE = process.env.BACKLOGLENS_DATA || join(homedir(), '.backloglens', 'items.json');

function load(): BacklogItem[] {
  if (!existsSync(DATA_FILE)) return [];
  try { return JSON.parse(readFileSync(DATA_FILE, 'utf8')); } catch { return []; }
}
function save(items: BacklogItem[]) {
  mkdirSync(join(DATA_FILE, '..'), { recursive: true });
  writeFileSync(DATA_FILE, JSON.stringify(items, null, 2));
}

function parseArgs(argv: string[]): { cmd: string; flags: Record<string, string | boolean>; positional: string[] } {
  const [cmd = '', ...rest] = argv;
  const flags: Record<string, string | boolean> = {};
  const positional: string[] = [];
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = rest[i + 1];
      if (next === undefined || next.startsWith('--')) flags[key] = true;
      else { flags[key] = next; i++; }
    } else positional.push(a);
  }
  return { cmd, flags, positional };
}

function usage(): never {
  console.error(`backloglens — local-first backlog triage

Commands:
  add --title T [--source issue|todo|note] [--urgency low|medium|high|critical]
      [--due YYYY-MM-DD] [--tags a,b] [--effort MINUTES] [--priority N] [--context TEXT]
  list [--source S] [--tag T] [--snoozed] [--all]
  rank
  snooze <id> --until DATE [--reason TEXT]
  unsnooze <id>
  export [--file PATH]

Data file: ${DATA_FILE}`);
  process.exit(1);
}

function fmtItem(i: BacklogItem): string {
  const bits = [`[${i.source}]`, i.id, i.title];
  if (i.dueDate) bits.push(`due ${i.dueDate.slice(0, 10)}`);
  if (i.urgency !== 'medium') bits.push(i.urgency);
  if (i.status === 'snoozed') bits.push(`snoozed until ${(i.snoozedUntil ?? '').slice(0, 10)}`);
  if (i.tags.length) bits.push(`#${i.tags.join(',#')}`);
  return bits.join(' ');
}

async function main() {
  const { cmd, flags, positional } = parseArgs(process.argv.slice(2));
  const items = load();

  switch (cmd) {
    case 'add': {
      const title = flags.title as string | undefined;
      if (!title) usage();
      const now = new Date().toISOString();
      const item: BacklogItem = {
        id: (flags.id as string) || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        source: ((flags.source as ItemSource) || 'todo'),
        status: 'open',
        dueDate: flags.due as string | undefined,
        tags: typeof flags.tags === 'string' ? flags.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        urgency: ((flags.urgency as Urgency) || 'medium'),
        effortMinutes: flags.effort ? Number(flags.effort) : undefined,
        priority: flags.priority ? Number(flags.priority) : undefined,
        context: flags.context as string | undefined,
        createdAt: now,
        updatedAt: now,
      };
      if (!['issue', 'todo', 'note'].includes(item.source)) { console.error('invalid --source'); process.exit(1); }
      if (!['low', 'medium', 'high', 'critical'].includes(item.urgency)) { console.error('invalid --urgency'); process.exit(1); }
      items.push(item);
      save(items);
      console.log(`added ${item.id}: ${item.title}`);
      break;
    }
    case 'list': {
      let out = mergeQueue(items).items;
      if (flags.all !== true) out = activeQueue(out);
      if (flags.source) out = out.filter(i => i.source === flags.source);
      if (flags.tag) out = out.filter(i => i.tags.includes(String(flags.tag).toLowerCase()));
      if (flags.snoozed === true) out = out.filter(i => i.status === 'snoozed');
      if (out.length === 0) { console.log('(queue is empty)'); break; }
      for (const i of out) console.log(fmtItem(i));
      break;
    }
    case 'rank': {
      const ranked = rankQueue(activeQueue(mergeQueue(items).items));
      if (ranked.length === 0) { console.log('(queue is empty)'); break; }
      ranked.forEach((r, idx) => {
        console.log(`${idx + 1}. [${r.score.toFixed(1)}] ${r.item.title}`);
        console.log(`   why: ${r.reason}`);
      });
      const top = ranked[0];
      console.log(`\nNext action: ${top.item.title}`);
      console.log(`Reason: ${top.reason}`);
      break;
    }
    case 'snooze': {
      const id = positional[0];
      const until = flags.until as string | undefined;
      if (!id || !until) usage();
      const idx = items.findIndex(i => i.id === id);
      if (idx === -1) { console.error(`no item with id ${id}`); process.exit(1); }
      try {
        items[idx] = snoozeItem(items[idx], until, flags.reason as string | undefined);
      } catch (e) { console.error((e as Error).message); process.exit(1); }
      save(items);
      console.log(`snoozed ${id} until ${until}`);
      break;
    }
    case 'unsnooze': {
      const id = positional[0];
      const idx = items.findIndex(i => i.id === id);
      if (idx === -1) { console.error(`no item with id ${id}`); process.exit(1); }
      items[idx] = unsnoozeItem(items[idx]);
      save(items);
      console.log(`unsnoozed ${id}`);
      break;
    }
    case 'export': {
      const file = (flags.file as string) || DATA_FILE;
      const out = mergeQueue(items);
      writeFileSync(file, JSON.stringify(out, null, 2));
      console.log(`exported ${out.items.length} item(s) to ${file}`);
      break;
    }
    default:
      usage();
  }
}

main().catch(e => { console.error(e); process.exit(1); });
