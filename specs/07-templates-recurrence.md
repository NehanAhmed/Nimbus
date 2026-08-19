## Issue Templates & Recurrence

Add per-workspace issue templates (roadmap #14): reusable titles/descriptions/labels/priority/assignee that admins define and any member can apply into the board — plus a recurrence schedule (daily/weekly/monthly) that the API materializes into new issues automatically.

# What you have to build

- **Schema (`packages/types`)**
  - `RECURRENCE_FREQUENCIES` + `RecurrenceFrequency` in `constants.ts` (`none | daily | weekly | monthly`), and `template.created/updated/deleted/applied` appended to `WORKSPACE_EVENTS`.
  - `createIssueTemplateSchema`: `{ name (≤80, unique per workspace), title (≤200), description (nullable), priority (default none), assigneeId (nullable), labelIds (array, default []), recurrence (default none) }`.
  - `updateIssueTemplateSchema`: all-optional with at-least-one-field refine.
- **DB migration**
  - `issue_templates` table: `id` uuid PK, `workspace_id` FK → workspaces (cascade), `name`, `title`, `description`, `priority`, `assignee_id` (nullable, FK → users), `label_ids` jsonb default `[]`, `recurrence`, `next_run_at` timestamptz (nullable — scheduler-owned), `created_by_id`, `created_at`, `updated_at`; unique `(workspace_id, name)`; indexes on `(workspace_id, created_at)` and `(next_run_at)`.
  - Generate + apply exactly like spec 05/06 (manual `apply-sql.ts`; never `push`).
- **API**
  - `GET /workspace/:ref/templates` (member) — list, name-sorted. `POST` (admin) — creates; when `recurrence` is set, `next_run_at` seeds from `nextRecurrenceDate(recurrence, now)`; `409` on duplicate name (`23505`). `PATCH` (admin) — recompute `next_run_at` only when the recurrence changed: to `none` → `null`, otherwise re-anchor from now. `DELETE` (admin). `POST /:templateId/apply` (member) — materializes an issue (see helper).
  - All mutations publish the matching `template.*` event.
- **Template helper (`helpers/template.helper.ts`)**
  - `nextRecurrenceDate(freq, from)`: daily +24h, weekly +7d, monthly → UTC calendar month clamped to the last day; `none` → `null`.
  - `reanchorNextRunAt(freq, prev, now)`: if `now − prev` exceeds 2× the interval (daily 24h / weekly 7d / monthly 30d — threshold only, not exact scheduling), jump to `nextRecurrenceDate(freq, now)`; otherwise advance from `prev`. Missed runs are skipped, never replayed.
  - `createIssueFromTemplate(workspaceId, template, actorId)`: drift-corrects the assignee (must still be a member) and filters deleted labels; assigns the next issue number and `position` at the end of the `todo` column; inserts the issue + label rows (compensation: delete issue + activity + label rows on failure); logs activity; best-effort notifications; publishes `issue.created` and `template.applied` (`{ templateId, issue }`).
- **Recurrence scheduler (`jobs/recurrence.ts`)**
  - Runs in-process: one tick per 60s plus a catch-up pass at boot (`startRecurrenceScheduler()` wired in `src/index.ts`, stopped on shutdown).
  - **No advisory locks** — the neon-http driver is stateless. Instead each template is claimed with an atomic conditional UPDATE: `SET next_run_at = <computed> WHERE id = ? AND next_run_at <= now() RETURNING`. A racing process loses (0 rows) and skips.
  - If `createIssueFromTemplate` throws, restore `next_run_at` to the previous value with the same conditional WHERE (never clobbers a newer value); the next tick retries. `publishMessage` never throws, so Redis downtime cannot double-materialize.
- **Frontend (`apps/dashboard`)**
  - Templates feature: `features/templates/*` (api client, query keys, `useTemplates`, create/update/delete/apply mutations) mirroring the labels feature; cache-sync registers the four `template.*` events (upsert into the name-sorted list cache; `template.applied` invalidates the workspace's issue queries).
  - `/workspaces/:workspaceSlug/templates` page + sidebar entry: cards show name, title, priority, recurrence badge; Apply for all members; edit/delete for admins/owners; admin-gated create/edit dialog with name/title/description/priority/assignee/labels/recurrence fields.
  - `IssueDialog` gains a templates prop: while **creating**, a "Template" select prefills title/description/priority/assignee/labels (still editable); ignored while editing.

Follow the existing route/controller/helper structure and patterns (see the labels + issues modules). Add the API surface to `@docs/API.md` and tick the boxes in `@docs/Nimbus-API-Checklist.md`. Write professional, production-ready, industry-level code. Keep everything separate and structured.