# BacklogLens

Local-first triage queue that merges issues, todos and notes into one ranked list and tells you the single next action with the reason.

## Layout

- `packages/core` — ranking, snooze, merge and storage logic (pure functions + storage adapter)
- `packages/cli` — local commands (add, list, rank, snooze, unsnooze, export, import)
- `apps/web` — local browser UI (Vite + TypeScript, no framework)

## Develop

```sh
npm install
npm test
npm run typecheck
npm run build
```

## CLI

```sh
npm run start --workspace @backloglens/cli -- list
npm run start --workspace @backloglens/cli -- rank
npm run start --workspace @backloglens/cli -- add --title "Fix login" --source issue --urgency high --due 2026-12-05
```

Data file: `~/.backloglens/items.json` (override with `BACKLOGLENS_DATA`).

## Web UI

```sh
npm run dev --workspace @backloglens/web
```

Open the printed URL. The queue view shows the next-action panel, filters (source, tag, due date, snoozed state), a ranked queue with reasons, one-click snooze/unsnooze/done, JSON export/import, and keyboard navigation (`j`/`k` move, `s` snooze, `u` unsnooze, `d` done, `/` focus tag filter). Items persist in `localStorage`.

## Obsidian plugin (later)

JSON import/export: `export` writes a versioned envelope (`{version, exportedAt, items}`) to stdout or `--file`; `import` reads it (or a bare array / Queue shape) from `--file` or stdin and merges into the queue, deduping by id. The web app uses the same `serializeQueue`/`parseQueue` helpers.

Notes import via `noteToItem`/`notesToItems` (`packages/core/src/notes.ts`): parses YAML-ish frontmatter (`title`, `tags`, `due`, `urgency`, `effort`, `priority`) from an Obsidian-style markdown note and produces a `note`-source `BacklogItem` that merges into the same queue. All logic lives in `packages/core` as pure functions (`mergeQueue`, `rankQueue`, `snoozeItem`, `unsnoozeItem`, `activeQueue`) with a `StorageAdapter` interface. An Obsidian plugin can import `@backloglens/core`, adapt its vault/file storage to the adapter, and render a sidebar/command-palette queue — the web UI, CLI and plugin share one ranked-queue engine.
