#!/usr/bin/env node
import { writeFileSync, readFileSync } from 'node:fs';
import {
  mergeQueue, rankQueue, snoozeItem, unsnoozeItem, activeQueue,
  JsonFileStorage, defaultDataFile, serializeQueue, importQueue,
  type BacklogItem, type ItemSource, type Urgency,
} from '@backloglens/core';

const DATA_FILE = process.env.BACKLOGLENS_DATA || defaultDataFile();
const storage = new JsonFileStorage(DATA_FILE);

function load(): BacklogItem[] { return storage.load(); }
function save(items: BacklogItem[]) { storage.save(items); }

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
      [--due YYYY-MM-DD] [--tag a,b | --tags a,b] [--effort MINUTES] [--priority N] [--context TEXT]
  list [--source S] [--tag T] [--snoozed] [--all]
  rank
  snooze <id> --until DATE [--reason TEXT]
  unsnooze <id>
  export [--file PATH]
  import [--file PATH]

Data file: ${DATA_FILE}`);
  process.exit(1);
}

function fmtItem(i: BacklogItem): string {
  const bits = [`[${i.source}]`, i.id, i.title];
  if (i.dueDate) bits.push(`due ${i.dueDate.slice(0, 10)}`);
  if (i.urgency !== 'medium') bits.push(i.urgency);
  if (i.status === 'snoozed') {
    bits.push(`snoozed until ${(i.snoozedUntil ?? '').slice(0, 10)}`);
    if (i.snoozeReason) bits.push(`reason: ${i.snoozeReason}`);
  }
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
        tags: (typeof flags.tag === 'string' ? flags.tag : typeof flags.tags === 'string' ? flags.tags : '').split(',').map(t => t.trim()).filter(Boolean),
        urgency: ((flags.urgency as Urgency) || 'medium'),
        effortMinutes: flags.effort ? Number(flags.effort) : undefined,
        priority: flags.priority ? Number(flags.priority) : undefined,
        context: flags.context as string | undefined,
        createdAt: now,
        updatedAt: now,
      };
      if (flags.source === true || !['issue', 'todo', 'note'].includes(item.source)) { console.error(`invalid --source: ${flags.source === true ? '(missing value)' : item.source} (expected issue|todo|note)`); process.exit(1); }
      if (!['low', 'medium', 'high', 'critical'].includes(item.urgency)) { console.error(`invalid --urgency: ${item.urgency}`); process.exit(1); }
      if (item.dueDate !== undefined && isNaN(new Date(item.dueDate).getTime())) { console.error(`invalid --due date: ${item.dueDate}`); process.exit(1); }
      if (flags.effort !== undefined && (!/^-?\d+(\.\d+)?$/.test(String(flags.effort)) || !isFinite(item.effortMinutes!))) { console.error(`invalid --effort: ${flags.effort} (expected a number of minutes)`); process.exit(1); }
      if (flags.priority !== undefined && (!/^-?\d+(\.\d+)?$/.test(String(flags.priority)) || !isFinite(item.priority!))) { console.error(`invalid --priority: ${flags.priority} (expected a number)`); process.exit(1); }
      items.push(item);
      save(items);
      console.log(`added ${item.id}: ${item.title}`);
      break;
    }
    case 'list': {
      let out = mergeQueue(items).items;
      if (flags.snoozed === true) out = out.filter(i => i.status === 'snoozed');
      else if (flags.all !== true) out = activeQueue(out);
      if (flags.source) out = out.filter(i => i.source === flags.source);
      if (flags.tag) out = out.filter(i => i.tags.includes(String(flags.tag).toLowerCase()));
      if (out.length === 0) { console.log('(queue is empty)'); break; }
      for (const i of out) console.log(fmtItem(i));
      break;
    }
    case 'rank': {
      const ranked = rankQueue(activeQueue(mergeQueue(items).items));
      if (ranked.length === 0) console.log('(queue is empty)');
      ranked.forEach((r, idx) => {
        console.log(`${idx + 1}. [${r.score.toFixed(1)}] ${r.item.title}`);
        console.log(`   why: ${r.reason}`);
      });
      if (ranked.length) {
        const top = ranked[0];
        console.log(`\nNext action: ${top.item.title}`);
        console.log(`Reason: ${top.reason}`);
      }
      const snoozed = mergeQueue(items).items.filter(i => i.status === 'snoozed');
      if (snoozed.length) {
        console.log('\nSnoozed:');
        for (const i of snoozed) {
          console.log(`  [${i.id}] ${i.title} — until ${(i.snoozedUntil ?? '').slice(0, 10)}${i.snoozeReason ? ` (${i.snoozeReason})` : ''}`);
        }
      }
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
      const file = flags.file as string | undefined;
      const json = serializeQueue(items);
      if (file) { writeFileSync(file, json); console.log(`exported ${items.length} item(s) to ${file}`); }
      else console.log(json);
      break;
    }
    case 'import': {
      const file = flags.file as string | undefined;
      let raw: string;
      try {
        raw = file ? readFileSync(file, 'utf8') : readFileSync(0, 'utf8');
      } catch (e) {
        const code = (e as NodeJS.ErrnoException).code;
        if (code === 'ENOENT') console.error(`import: file not found: ${file}`);
        else console.error(`import: could not read ${file ?? 'stdin'}: ${(e as Error).message}`);
        process.exit(1);
      }
      let merged: BacklogItem[];
      try {
        merged = importQueue(raw!, items);
      } catch (e) {
        console.error(`import: invalid queue JSON: ${(e as Error).message}`);
        process.exit(1);
      }
      save(merged);
      console.log(`imported; queue now has ${merged.length} item(s)`);
      break;
    }
    default:
      usage();
  }
}

main().catch(e => { console.error(e); process.exit(1); });
