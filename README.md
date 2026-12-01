# BacklogLens

**A local-first triage queue that merges issues, todos and notes into one ranked list and tells you the single next action — with the reason — instead of leaving you to sort a kanban board by feel.**

No accounts, no paid services. Data lives in a local JSON file (CLI) or `localStorage` (web).

## Why BacklogLens?

| Tool | Shows status | Ranks by priority | Explains *why* | Merges issues + todos + notes | One-click snooze |
| --- | --- | --- | --- | --- | --- |
| Kanban boards | ✅ | ❌ | ❌ | ❌ | ❌ |
| Todo apps | ✅ | ⚠️ (manual) | ❌ | ❌ | ⚠️ |
| Issue trackers | ✅ | ⚠️ | ❌ | ❌ | ❌ |
| Obsidian inbox notes | ❌ | ❌ | ❌ | ⚠️ | ❌ |
| **BacklogLens** | ✅ | ✅ | ✅ | ✅ | ✅ |

BacklogLens scores every item by due date, effort, dependencies, recency and explicit priority, and prints a human-readable reason per item — so the top of the queue is not just "first", it is *explainable*.

## Features

- Unified item model for issues, todos and notes (source, due date, tags, urgency, effort, priority, context)
- Ranking engine with a human-readable reason per item
- One-click snooze with return date and reason; snoozed items leave the active queue
- Next-action panel: the top item, why it is first, and the exact next step
- Keyboard-first queue view with filters (source, tag, due date, snoozed state)
- JSON import/export (versioned envelope) and Obsidian-style note import
- All logic in `packages/core` as pure functions + a storage adapter — the web UI, CLI and a future Obsidian plugin share one ranked-queue engine

## Install

Requires Node 20+.

```sh
npm install
npm run build
```

## Run

### CLI

```sh
# add an item
npm run start --workspace @backloglens/cli -- add --title "Fix login" --source issue --urgency high --due 2026-12-05 --tag auth

# list the active queue
npm run start --workspace @backloglens/cli -- list

# ranked queue with reasons + next action
npm run start --workspace @backloglens/cli -- rank

# snooze / unsnooze
npm run start --workspace @backloglens/cli -- snooze <id> --until 2026-12-10 --reason "waiting on review"
npm run start --workspace @backloglens/cli -- unsnooze <id>

# export / import (JSON envelope on stdout or --file; import reads --file or stdin)
npm run start --workspace @backloglens/cli -- export --file queue.json
npm run start --workspace @backloglens/cli -- import --file queue.json
```

Data file: `~/.backloglens/items.json` (override with the `BACKLOGLENS_DATA` env var).

### Web UI

```sh
npm run dev --workspace @backloglens/web
```

Open the printed URL. The queue view shows the next-action panel, filters (source, tag, due before/after, snoozed state), a ranked queue with per-item score and reason, one-click snooze/unsnooze/done, JSON export (download) and import (file picker), and keyboard navigation (`j`/`k` move, `s` snooze, `u` unsnooze, `d` done, `/` focus tag filter). Items persist in `localStorage`.

## Tests

```sh
npm test          # Vitest
npm run typecheck
```

## Layout

- `packages/core` — types, merge, rank, snooze, storage, import/export, notes adapter (pure functions + `StorageAdapter`)
- `packages/cli` — local commands: `add`, `list`, `rank`, `snooze`, `unsnooze`, `export`, `import`
- `apps/web` — local browser UI (Vite + TypeScript, no framework)

## Core API (`@backloglens/core`)

Pure functions — no I/O except the storage adapter:

- `mergeQueue(items)` — normalize and merge mixed sources into one queue
- `rankQueue(items, now?)` — score and sort items, each with a human-readable reason
- `activeQueue(items, now?)` — open, non-snoozed items
- `snoozeItem(item, until, reason, now?)` / `unsnoozeItem(item, now?)`
- `serializeQueue(items)` / `parseQueue(raw)` / `importQueue(existing, raw)` — versioned JSON envelope round-trip
- `noteToItem({ path, content })` / `notesToItems(notes)` — Obsidian-style markdown notes → `note`-source items
- `StorageAdapter` interface + `JsonFileStorage` (atomic write, corrupt-file safe)

## Obsidian plugin (later)

The plugin wraps `packages/core` — no logic is duplicated in the UI.

1. Import `@backloglens/core` (or copy the pure functions into the plugin bundle).
2. Adapt vault storage to the `StorageAdapter` interface (e.g. load/save a JSON file in the vault, or keep items in memory and persist on change).
3. Use `notesToItems` to parse vault notes (frontmatter: `title`, `tags`, `due`, `urgency`, `effort`, `priority`) into the same queue as issues/todos.
4. Render a sidebar or command-palette queue: `rankQueue` for the ranked list, `activeQueue` for the active set, the top item + reason as the next action, and `snoozeItem`/`unsnoozeItem` for one-click snooze.

Because all logic lives in `packages/core` as pure functions, the web UI, CLI and the plugin share one ranked-queue engine and can be tested identically.

## Import/export format

```json
{ "version": 1, "exportedAt": "<iso>", "items": [ /* BacklogItem[] */ ] }
```

`parseQueue` also accepts a bare array or a `{ items: [...] }` shape. `importQueue` merges with existing items, deduping by id.
