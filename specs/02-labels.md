## Labels and Label Assignment.

I want you to create the complete labels feature in @apps/api: workspace-scoped label CRUD and label assignment on issues.

# What you have to build

- Label CRUD routes mounted at `/workspace/:workspaceId/labels`:
  - `POST` — create (`admin`), `GET` (list + get, `member`), `PATCH` — update (`admin`), `DELETE` (`admin`).
  - Label `name` (1–50 chars, unique per workspace) and `color` (`#rrggbb` hex).
  - Deleting a label must also remove its `issue_labels` rows (manual cascade — no transactions).
- Label assignment on issues:
  - `createIssue` accepts `labelIds`; every ID must belong to the workspace, duplicates are deduped.
  - `updateIssue` accepts `labelIds` with replace semantics: `[]` clears all labels, omitting the field leaves labels untouched.
  - `getIssue` / `listIssues` return `labels: [{ id, name, color }]` on every issue; `listIssues` supports a `labelId` filter.
  - Label changes write `activity_log` entries (`label_added` / `label_removed` with `{ labelId, labelName }` meta).
- Shared Zod schemas + constants in @packages/types (never in the API).
- Unique index on `(workspace_id, name)` in the DB (already added via drizzle-kit migration).
- No transactions: multi-write operations are sequential awaits with manual compensation (see `createIssue` label assignment — on failure, delete the issue and its rows).

Follow the existing route/controller/helper structure and patterns (see `issue` and `invite` modules). Add the API surface to @docs/API.md and check the box in @docs/Nimbus-API-Checklist.md.

Write professional, production-ready, industry-level code. Keep everything separate and structured.
