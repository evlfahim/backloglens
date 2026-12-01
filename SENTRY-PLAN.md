# BacklogLens

> A local-first triage queue that merges issues, todos and notes into one ranked list and tells you the single next action with the reason, instead of leaving you to sort a kanban board by feel.

Task: BacklogLens: local-first backlog triage that merges issues, todos and notes into a ranked queue with reasons and one-click snooze; better than kanban by explaining the next action, later an Obsidian plugin #productivity #obsidian #web _(idea from Jarvis)_

## Why it is better than what exists
- Kanban boards that show status but not priority
- Todo apps that store items but do not explain why one matters now
- Issue trackers that separate tasks from notes and context
- Obsidian inbox notes that are not actionable

## Features
- Unified item model for issues, todos and notes with source, due date, tags, urgency and context
- Ranking engine that scores items by due date, effort, dependencies, recency and explicit priority, with a human-readable reason per item
- One-click snooze with return date and reason
- Next-action panel showing the top item, why it is first and the exact next step
- Local-first storage with import/export and no required accounts
- Keyboard-first queue view with filters for source, tag, due date and snoozed state
- Obsidian-compatible note sync later, with core logic independent of the UI

## Stack
TypeScript monorepo: packages/core for ranking/snooze/merge logic, packages/cli for local commands, apps/web for a local browser UI; Node 20+, Vite, Vitest, SQLite via better-sqlite3 or plain JSON file fallback, no paid services

## Becoming a plugin
Keep all logic in packages/core with pure functions and a storage adapter; the Obsidian plugin later calls the same core through a small adapter and renders a sidebar/command palette queue, so the web UI, CLI and plugin share one ranked-queue engine

## Steps
- [x] 1. Initialize the repo with npm workspaces, TypeScript, Vitest and a root README placeholder
- [x] 2. Add packages/core with item, source and queue types and a failing test for merging issues, todos and notes
- [x] 3. Implement the merge/normalize step and verify mixed sources produce one queue
- [x] 4. Add ranking tests for due date, priority, effort and recency
- [x] 5. Implement the scoring engine with reasons and verify the top item is explainable
- [x] 6. Add one-click snooze with return date and reason, plus tests for snoozed items leaving the active queue
- [x] 7. Build the CLI with add, list, rank, snooze and export commands and verify output
- [x] 8. Add local storage adapter and verify data persists across runs
- [x] 9. Build the web queue view with filters, next-action panel and snooze button
- [x] 10. Add import/export for JSON and verify round-trip
- [x] 11. Add Obsidian-oriented note adapter and verify notes import into the same queue
- [x] 12. Write the README with how to run the CLI/web app and how to wrap packages/core as an Obsidian plugin
- [x] 13. Validate --effort/--priority/--due in CLI add and reject non-numeric or invalid dates with a clear error
- [x] 14. Fix README/CLI tag flag mismatch (accept --tag or update docs) and make --snoozed work without --all
- [ ] 15. Return a clean error for missing import files and include the offending value in invalid --source errors
- [ ] 16. Show snooze reason in list/rank output and verify the README npm invocation examples actually run
