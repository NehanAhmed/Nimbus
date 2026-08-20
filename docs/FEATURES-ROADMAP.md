# Nimbus — Features to Add (Roadmap)

> A professional feature roadmap for the Nimbus issue tracker, derived from a full audit of the codebase (docs, `apps/api`, `packages/types`, `apps/dashboard`). Thirty-two features in three tiers — best to have, and must-have — with rationale, rough scope, and a suggested implementation order.

## 1. Audit Summary — What Already Exists

**Backend (`apps/api`, Express 5 + ESM, Drizzle/Neon Postgres):**

- **Auth** — register → email verification via Resend (hashed one-time tokens), login (blocks unverified accounts), forgot/reset password, refresh-token rotation, logout, profile + email change (un-verifies and re-emails), change-password. JWT access (15m) + refresh (7d) in httpOnly cookies, SHA-256 hashed refresh tokens, timing-safe anti-enumeration, five rate limiters (auth 5/min, email 3/min, general 100/min, workspace read 120/min, workspace write 30/min).
- **Workspaces** — create/list/get/rename/delete, slug routing, RBAC (`owner > admin > member`), member role change and removal with `outranks` guards, single-use bcrypt invite links (generate/list/revoke/join).
- **Issues** — CRUD, status (`todo`/`in_progress`/`in_review`/`done`), priority (`none`/`low`/`medium`/`high`/`urgent`), assignee, label assignment, Postgres full-text search + trigram ILIKE, filters (status/priority/assignee/label/search + limit/offset), per-issue activity log, creator-or-admin delete guard.
- **Labels** — workspace-scoped CRUD with unique names.
- **Realtime** — authenticated WebSocket, Redis pub/sub broadcast, per-workspace subscriptions, heartbeat, message rate limits, CSWSH origin check, automatic cleanup on member-removed / workspace-deleted.
- **Frontend (`apps/dashboard`)** — full auth UI, kanban board (dnd-kit + optimistic rollback), issue detail + activity feed, labels, workspace/member/invite management, realtime cache sync, profile. `apps/web` is a finished marketing site; `apps/docs` is still boilerplate.
- **Conventions already established** — Zod schemas live in `@nimbus/types` (never the API); no DB transactions (sequential awaits + manual compensation); responses use `sendSuccess`/`sendError`; every route has a rate limiter + `authMiddleware` + `requireWorkspaceRole(...)`; realtime events published via Redis `workspace-events` channel; docs kept in sync in `docs/API.md` and `docs/Nimbus-API-Checklist.md`.

**Gaps confirmed during the audit:** no comments (only the change activity log), no persisteent issue ordering server-side (board order is visual-only), no due dates/sprints/estimates, no notifications of any kind, no avatars, no invite-by-email, no workspace-level audit log, single active session per user, plain-text fields (no markdown), UUID-only references (no issue numbers), no analytics, no webhooks/integrations, no API versioning.

**Resolved since the audit:** comments (#1), persisted `position` ordering (#2), issue numbers `NB-123` (#3), watchers + notifications + mentions (#6/#7), and markdown rendering + lightweight editor (#4) are implemented (P0). The P0 batch is complete — remaining work is the P1 batch.

---

## 2. Tier 1 — Must-Have (core product completeness)

### 1. Issue Comments
Threaded discussion on issues — separate from the change activity log. Adds an `issue_comments` table and `POST/GET/PATCH/DELETE /workspace/:workspaceId/issues/:issueId/comments`, plus realtime `comment.created/updated/deleted` events. This is the single biggest missing collaboration feature; issues are where teams actually talk.

### 2. Manual Issue Ordering (persisted position)
The PRD/checklist explicitly notes intra-column reorder is visual-only — there is no `position` column server-side. Add a `position` column (float or integer sequence per status column), a reorder endpoint (e.g. `PATCH /issues/reorder` accepting an ordered list of ids per column), and persist dnd-kit drops. Fixes a real UX lie today: reordering should survive a reload.

### 3. Issue Numbers / Short IDs
Expose human identifiers like `NB-123` derived from a per-workspace sequence (store `number` on the issue, unique per workspace). Accept them in route params alongside UUIDs (like slugs). Cleaner URLs, printable ticket IDs, a professional feel the dashboard can display prominently.

### 4. Markdown + Rich Text on descriptions/comments
Render markdown in titles, descriptions, and comments (with a lightweight editor). Replace plain-text DB fields semantics with a markdown-capable renderer on the frontend. Huge usability upgrade over the current plain `<textarea>` content. — **Done** (P0): `react-markdown` + `remark-gfm` renderer (safe — raw HTML is escaped) for descriptions and comment bodies, plus a lightweight formatting toolbar (bold/italic/strike/code/link/heading/quote/lists/code-block) in the comment composer and issue dialog. Content stays stored as plain markdown text in the DB; rendering is frontend-only.

### 5. Attachments / File Uploads
Add files to issues and comments (screenshots for bugs, logs, specs). Requires an object store (Cloudflare R2/S3), presigned upload endpoints, an `issue_attachments` table, thumbnail handling, and strict size/type validation (see the `security-review` skill upload patterns).

### 6. Issue Watchers + Assignment Notifications
An `issue_watchers` join table (creator/assignee auto-watch) plus an in-app notification center: `notifications` table, `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`. Optional opt-in email for assignment, mentions, and status changes. Without this, async work never surfaces. — **Done** (P0): watchers + user-scoped notifications with `assigned | mentioned | status_changed | commented` types, targeted `notification.created` realtime delivery, bell + Watch button in the dashboard.

### 7. @Mentions in descriptions/comments
Parse `@name` against workspace members, emit mention notifications, and auto-watch the issue. Pairs with #6 — a mention is the clearest signal that someone's attention is needed. — **Done** (P0): server-side mention parsing (case-insensitive, word-boundary) on issue create/update + comment create, emitting `mentioned` notifications and auto-watching.

### 8. Due Dates + Calendar/Schedule View
`dueDate` (and optional `startDate`) columns on issues, date filters, overdue highlighting, and a calendar/list schedule view. Issue trackers without deadlines feel like toys.

### 9. Sprints / Iterations + Backlog
A `sprints` table (name, dates, active flag) with `sprint_issues` membership, the board scoped by sprint, and a distinct backlog. This is what turns a list into a *planning* tool.

### 10. Workspace Audit Log
Today `activity_log` is only issue-scoped. Add workspace-scoped audit events (member joined/removed/role-changed, invite created/revoked, workspace renamed, label deleted) with an `admin`-gated `GET /workspace/:workspaceId/audit`. Professional and enterprise expectations.

### 11. Bulk Issue Operations
Select multiple issues → batch delete, assign, set status/priority, apply labels, or move to a sprint. Common admin workflow, easy with `inArray` and the existing helpers.

### 12. Avatars / Profile Photos
`avatarUrl` on users, an upload endpoint (reuse attachment storage), rendered in board cards, the members list, activity feed, and comments. Makes the product feel alive and orienting.

---

## 3. Tier 2 — High Value (professional tooling)

### 13. Invite by Email + Email Delivery of Invites
Let admins invite a specific email (pending membership or auto-created unverified account) and email the invite link through the existing Resend service instead of copy-pasting links manually.

### 14. Recurring Issues & Issue Templates
Per-workspace `issue_templates` to prefill title/description/labels/priority, plus recurrence (daily/weekly/monthly) that generates new issues automatically. Great for standups, checklists, and process-heavy teams.

### 15. Issue Types & Estimates
Add `type` (`bug`/`task`/`feature`/`epic`/`story`) and an estimate (story points or hours) to issues. Board column totals and filters let teams plan and forecast — broadens modeling beyond status + priority.

### 16. Dependencies & Blocking
An `issue_links` table (`blocked_by`/`blocks`/`related`/`duplicates`), link UI, and "unblocked" realtime events. Essential for complex or cross-team workflows.

### 17. Issue Export
CSV/JSON/Markdown export of filtered issues (and optionally a full workspace backup). Data portability is a professional expectation and pairs with #31.

### 18. Saved Views / Custom Filters
Named, per-workspace saved filter sets (status + priority + assignee + label + search) with owner/role scoping. Supercharges the existing filter UI with minimal backend work.

### 19. Command Palette (⌘K) Global Search
Cross-workspace search for workspaces, issues, and members behind a small global-search endpoint. A power-user differentiator.

### 20. Dashboard & Analytics
Workspace overview: issue velocity, burndown (by sprint), cycle time, workload per assignee, and status/priority/label distribution. Aggregate endpoints plus a dashboard page.

### 21. Session Management UI
Replace the single refresh-token hash per user with a `sessions` table (device, last-seen), and list/revoke sessions from the profile. Security-conscious and enterprise-ready.

### 22. Two-Factor Authentication (TOTP)
Enable/verify/disable TOTP on the profile and require a code on login when enabled. High-value, self-contained (no external identity provider).

---

## 4. Tier 3 — Best-to-Have (differentiation & scale)

### 23. Webhooks
Subscribe workspace events (`issue.created`, etc.) to external URLs with signing secrets and a delivery/retry log. Unlocks the entire integration ecosystem.

### 24. Slack/Discord Notifications
Workspace webhook channels for key events (assignments, mentions, status changes). Ties into #6 and #23.

### 25. GitHub/GitLab Integration
Link PRs/commits to issues via repo webhooks; show branch/PR references on the issue. Strong pairing with the marketing site's "compare to Linear/Jira" story.

### 26. Import from Jira/Linear/CSV
Ingest issues into a workspace. The marketing site already positions against these tools — import closes the migration loop.

### 27. Workspace Presets / Defaults
Default label set, issue templates, default priority per workspace, and a workspace icon + description. Improves onboarding for new workspaces.

### 28. Notifications Digest Email
Daily/weekly digest of "assigned to you / mentioned / changed" for inactive users. Reuses the email service and the notification model from #6.

### 29. Undo / Soft-Delete for destructive actions
Tombstone deletes for issues and comments with a short undo window. Risk-reduction that pairs with the existing optimistic UI.

### 30. Realtime Presence
Per-workspace online/active member indicators over the existing WebSocket layer (presence map, join/leave events). Low cost, high perceived polish.

### 31. Account Deletion + Data Export
Self-serve full account deletion with a manual cascade (following the existing no-transaction compensation pattern) plus a personal-data export. Compliance and trust requirement.

### 32. API Versioning + Health/Status endpoint
Prefix routes (`/api/v1/…`), `GET /healthz` (liveness + DB/Redis probe) for load balancers and uptime monitors. Readiness hygiene — the deploy checklist in `docs/Nimbus-API-Checklist.md` is still unchecked.

---

## 5. Suggested Implementation Order

1. **P0 batch** — Comments (#1) → Issue ordering (#2) → Notifications + watchers + mentions (#6/#7) → Markdown (#4). These complete the core loop. — **Complete.**
2. **P1 batch** — Due dates (#8) → Sprints + backlog (#9) → Avatars (#12) → Audit log (#10) → Bulk ops (#11).
3. **P2 batch** — Invite-by-email (#13) → Templates/recurrence (#14) → Estimates/types (#15) → Dependencies (#16) → Saved views (#18) → Analytics (#20) → Export (#17). — **Complete.**
4. **P3 / differentiation** — Webhooks (#23) → Integrations (#24/#25/#26) → 2FA (#22) → Sessions (#21) → Presence (#30) → Command palette (#19).

---

## 6. Conventions Every Feature Must Follow

- **Schemas** live in `@nimbus/types` (Zod) — never in the API. Update `constants.ts` for new enums (types, estimate units, notification kinds, etc.).
- **Controllers + routes** follow the existing structure with a rate limiter (`workspaceReadLimiter`/`workspaceWriteLimiter`/`authLimiter`/`emailLimiter`), `authMiddleware`, and `requireWorkspaceRole(minRole)` as a literal.
- **No transactions** — the Neon HTTP driver has none. Multi-write operations are sequential awaits with manual compensation (see `createIssue` label assignment).
- **Responses** use `sendSuccess` / `sendError` / the `ApiResponse` shape.
- **Realtime** events published via the Redis `workspace-events` channel and consumed in `apps/api/src/index.ts`; remember `member.removed` / `workspace.deleted` cleanup semantics.
- **Search** stays Postgres full-text + trigram; never regenerate `issues.searchVector` with drizzle-kit push.
- **Security** — validate all input, never leak stack traces or PII, no console logging of secrets/tokens.
- **Docs** — add endpoints to `docs/API.md`, tick `docs/Nimbus-API-Checklist.md`, and hand off larger features as numbered `specs/` files.
- **Verification** — `turbo lint` → `turbo check-types` → `turbo build` (no test framework; manual verification).