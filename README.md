# BacklogLens

Local-first triage queue that merges issues, todos and notes into one ranked list and tells you the single next action with the reason.

> Status: early scaffold. See SENTRY-PLAN.md for the roadmap.

## Layout

- `packages/core` — ranking, snooze and merge logic (pure functions, storage adapter)
- `packages/cli` — local commands (add, list, rank, snooze, export)
- `apps/web` — local browser UI

## Develop

```sh
npm install
npm test
npm run build
```
