# Changelog

## 0.1.0

Initial release.

- Unified item model for issues, todos and notes (source, due date, tags, urgency, effort, priority, context, dependencies)
- Merge/normalize step producing one queue from mixed sources
- Ranking engine scoring by due date, effort, dependencies, recency and explicit priority, with a human-readable reason per item
- One-click snooze with return date and reason; snoozed items leave the active queue
- Next-action panel: top item, why it is first, and the exact next step
- Keyboard-first web queue view with filters (source, tag, due date, snoozed state)
- CLI: `add`, `list`, `rank`, `snooze`, `unsnooze`, `export`, `import`
- Local-first storage (JSON file with atomic writes; `localStorage` in the web UI)
- Versioned JSON import/export with round-trip support
- Obsidian-style note import (`notesToItems`)
- CLI input validation for `--effort`, `--priority`, `--due`, `--source`, `--urgency`
