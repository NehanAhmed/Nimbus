# Nimbus API Reference

**Base URL:** `http://localhost:4000` (dev) · **Last verified against:** commit `1d74835`

All routes live under `/auth` and `/workspace`. Every response follows the `ApiResponse` shape:

```jsonc
// Success
{ "success": true, "message": "…", "data": { } }

// Error
{ "success": false, "message": "…", "error": "…", "details": { } }
// `details` (e.g. Zod error format) is present only on validation failures.
```

Error codes used across endpoints: `400` invalid request/body, `401` unauthenticated/invalid session, `403` insufficient role **or unverified email** (`details.code: "EMAIL_NOT_VERIFIED"`), `404` not found, `409` conflict (duplicate name / already a member), `410` invite expired, `429` rate limited, `500` internal error.

## Authentication & cookies

- JWT access token (expiry `15m`) and refresh token (expiry `7d`) are set as **httpOnly cookies**: `accessToken`, `refreshToken`.
- `authMiddleware` validates the access token; if it has expired but the refresh cookie is still valid, it **silently reissues the access token only** (no refresh rotation, to avoid write races on parallel requests).
- Refresh-token rotation happens in the dedicated `POST /auth/refresh`.
- `logout` clears both cookies.

## Rate limits

| Limiter | Limit | Routes |
|---|---|---|
| `authLimiter` | 5/min | `POST /auth/register`, `POST /auth/login`, `POST /auth/verify-email`, `POST /auth/reset-password` |
| `emailLimiter` | 3/min | `POST /auth/forgot-password`, `POST /auth/resend-verification` |
| `generalLimiter` | 100/min | everything else under `/auth`, applied globally |
| `workspaceReadLimiter` | 120/min | all `GET` workspace/issue/label routes |
| `workspaceWriteLimiter` | 30/min | all `POST`/`PUT`/`PATCH`/`DELETE` workspace/issue/label routes |

Uses a Redis store when `REDIS_URL` connects; otherwise silently falls back to in-memory (limits reset on restart).

## Auth

Email verification: accounts are created **unverified** and emailed a one-time link (24h TTL) via Resend. `login` blocks unverified accounts with `403` + `details.code: "EMAIL_NOT_VERIFIED"` (no cookies set). One-time tokens are stored **SHA-256 hashed** in the `auth_tokens` table; the plaintext appears only in the email link. In development without `RESEND_API_KEY`, links are logged to the API console instead of sent. Changing the email on `PATCH /auth/profile` un-verifies the account until the new address is confirmed.

### POST /auth/register
`authLimiter` · No auth required.

```json
{ "email": "alice@example.com", "password": "secret123", "name": "Alice" }
```

- `email`: valid email; `password`: 8–128 chars; `name`: 1–100 chars (trimmed, **unique**).
- `201` — returns the user and emails a verification link. **No session is created: no auth cookies are set** — new accounts are unverified and must confirm their email before signing in. `emailVerified` is `false` on new accounts. The response is `400` (uniform, no details) if the email or name is taken — deliberately indistinguishable from a validation failure.

### POST /auth/login
`authLimiter` · No auth required.

```json
{ "email": "alice@example.com", "password": "secret123" }
```

`200` — returns the user and sets both auth cookies. `401` on bad credentials. `403` with `details: { "code": "EMAIL_NOT_VERIFIED" }` when the account exists but hasn't verified its email (no cookies set).

### POST /auth/verify-email
`authLimiter` · No auth required.

```json
{ "token": "the-one-time-token-from-the-email-link" }
```

Consumes the token and marks the account verified (`emailVerified: true`, `emailVerifiedAt` set). Re-verifying an already-verified account succeeds (idempotent). `200` — the updated user. `400` with a uniform message for invalid, expired, or already-used tokens.

### POST /auth/resend-verification
`emailLimiter` · No auth required.

```json
{ "email": "alice@example.com" }
```

Reissues a fresh verification link for an **existing, unverified** account (revoking any previous token of the same type). Always returns `200` with the same message regardless of whether the account exists or is already verified — anti-enumeration.

### POST /auth/forgot-password
`emailLimiter` · No auth required.

```json
{ "email": "alice@example.com" }
```

Always returns `200` with the same message (anti-enumeration). A reset link (60m TTL) is only emailed to **verified** accounts — never to unverified ones, so an attacker who registered with someone else's email can't take the account over.

### POST /auth/reset-password
`authLimiter` · No auth required.

```json
{ "token": "the-one-time-token-from-the-email-link", "newPassword": "newsecret456" }
```

Validates the token, rejects reusing the current password (`400`), hashes the new password, **revokes every session** (clears the stored refresh-token hash and both auth cookies), and consumes the token. `200` on success; `400` with a uniform message for invalid/expired/used tokens.

### POST /auth/refresh
`generalLimiter` · Requires the `refreshToken` cookie.

Rotates the refresh token (new refresh cookie + fresh access cookie, DB updated). `200` on success; `401` if the cookie is missing, invalid, or revoked (e.g. after logout).

### POST /auth/logout
`generalLimiter` · Authenticated (cookie-based).

Revokes the refresh token in the DB if a valid one is present, then clears both auth cookies. Always `200` with `{ success: true }` — even if the token was already invalid.

### GET /auth/profile
`generalLimiter` · `authMiddleware`.

`200` — current user: `{ id, email, name, emailVerified, emailVerifiedAt, createdAt, updatedAt }`.

### PATCH /auth/profile
`generalLimiter` · `authMiddleware`.

```json
{ "name": "Alex Morgan", "email": "alex@example.com" }
```

Partial update — `name` (1–100 chars, trimmed, unique) and/or `email` (valid, lowercased, unique); at least one field is required. `200` — the updated user. Reissues the access cookie when the email changes so the JWT payload stays in sync, and **un-verifies the account** (`emailVerified: false`) plus emails a fresh verification link — the new address must be confirmed before the account can sign in again. `409` if the new name or email collides with another account.

### POST /auth/change-password
`generalLimiter` · `authMiddleware`.

```json
{ "currentPassword": "secret123", "newPassword": "newsecret456" }
```

Verifies `currentPassword` (401 if incorrect; rejects reuse of the current password with 400), hashes the new password, **revokes the session** (clears the stored refresh-token hash and both auth cookies), and purges any outstanding password-reset tokens for the user so the client must sign in again. `200` on success.

## Workspaces

All workspace routes require `authMiddleware` and `requireWorkspaceRole(...)`.

> **`:workspaceId` accepts the workspace's UUID or its unique slug** (slugs are kebab-case, so the two are unambiguous). The middleware resolves a slug to the workspace id before checking membership, so every `/workspace/:workspaceId/...` route works with either form.

### GET /workspace
`workspaceReadLimiter` · Authenticated.

Lists the caller's workspace memberships: array of `{ id, name, slug, role, joinedAt }`.

### POST /workspace
`workspaceWriteLimiter` · Authenticated.

```json
{ "name": "Acme" }
```

`name`: 2–40 chars (trimmed). Creates the workspace with a unique slug (suffix `-<hex>` on collision) and makes the caller the **owner**. `201` on success; `409` if the name is already in use.

### POST /workspace/join
`workspaceWriteLimiter` · Authenticated.

```json
{ "inviteId": "uuid", "token": "invite-code" }
```

`201` — joins the workspace with the invite's role. Errors: `404` invite not found, `401` wrong invite code, `410` invite expired, `409` already a member.

### GET /workspace/:workspaceId
`workspaceReadLimiter` · `member`.

`200` — `{ id, name, slug, createdAt, memberCount, role }`. `404` if not found (or you're not a member).

### PUT /workspace/:workspaceId
`workspaceWriteLimiter` · `admin` (owner or admin).

```json
{ "name": "Acme Inc." }
```

Renames the workspace (unique slug re-resolved). `200` on success; `409` if the name is already in use.

### DELETE /workspace/:workspaceId
`workspaceWriteLimiter` · `owner`.

Cascades manually (no DB transactions): deletes issue labels, activity log, issues, labels, invites, and members before the workspace. `200` on success; `404` if not found.

## Members

### GET /workspace/:workspaceId/members
`workspaceReadLimiter` · `member`.

`200` — array of `{ id, name, email, avatarUrl, role, joinedAt }`.

### PATCH /workspace/:workspaceId/members/:userId/role
`workspaceWriteLimiter` · `admin`.

```json
{ "role": "admin" }
```

`role`: `admin` | `member`. Guards: the owner's role can never be changed; the actor must `outranks` the target; **only the owner may grant (or revoke) the admin role**. `200` on success; `403`/`404` otherwise.

### DELETE /workspace/:workspaceId/members/:userId
`workspaceWriteLimiter` · `admin`.

Removes a member. Guards: cannot remove yourself, cannot remove the owner, actor must `outranks` target. `200` on success.

## Invites

### POST /workspace/:workspaceId/invite
`workspaceWriteLimiter` + `emailLimiter` · `admin`.

```json
{ "role": "member", "expiresAt": "2026-08-15T00:00:00Z" }
```

`role`: `admin` | `member`; `expiresAt` must parse and be in the future; optional `email` (a valid email address).

- **Without `email`** (unchanged): `201` — `{ inviteId, token }`. The token is returned once (only the hash is stored) for copy-paste links.
- **With `email`**: the invitee is resolved — an existing user becomes a *pending membership* invite; an unknown email auto-provisions a user (derived unique name, `INVITE_PENDING_PASSWORD_HASH` sentinel, unverified). `409` if the email already belongs to a workspace member. The join link (`accept-invite` for new accounts, `join` otherwise) is emailed via Resend; **the token is never returned** — `201` — `{ inviteId, email, needsAccount }`.

### POST /auth/accept-invite
`authLimiter` · **public** (the invitee is not signed in yet).

```json
{ "inviteId": "uuid", "token": "invite-code", "name": "Jane Doe", "password": "hunter2" }
```

Claims an email invite for an auto-provisioned account: sets name/password, verifies the email, creates the membership, consumes the invite, and issues a fresh session (httpOnly cookies). Errors: `404` invite not found, `401` wrong invite code, `410` invite expired, `409` already a member, `400` when the invite targets an existing account (sign in and use the join link) or the account no longer has the pending-invite sentinel hash (e.g. a password was set via reset). `201` — `{ user, membership }`.

### GET /workspace/:workspaceId/invites
`workspaceReadLimiter` · `admin`.

`200` — array of `{ id, role, expiresAt, createdAt, createdBy: { id, name, email }, email }` (no tokens). `email` is non-null for email invites, `null` for invite links.

### DELETE /workspace/:workspaceId/invites/:inviteId
`workspaceWriteLimiter` · `admin`.

Revokes an invite. `200` on success; `404` if not found in this workspace.

## Audit log

### GET /workspace/:workspaceId/audit
`workspaceReadLimiter` · `admin`.

Paginated, newest-first workspace-scoped audit trail. Query params: `limit` (1–100, default 50), `offset` (default 0).

`200` — `{ items: WorkspaceAuditEntry[], total, limit, offset }`. Each entry: `{ id, action, meta, createdAt, user: { id, name, avatarUrl } }`. Actions: `workspace_created` · `workspace_renamed` (`{ from, to }`) · `member_joined` · `member_role_changed` (`{ userId, name, from, to }`) · `member_removed` (`{ userId, name }`) · `invite_created` (`{ inviteId, role, expiresAt }`) · `invite_revoked` (`{ inviteId, role }`) · `label_deleted` (`{ labelId, name, color }`).

Entries are written best-effort by the mutating controllers (`helpers/audit.helper.ts`) — an audit write failure never fails the action it records.

## Issues

Mounted at `/workspace/:workspaceId/issues`. All routes require `authMiddleware` + `requireWorkspaceRole("member")`.

Status: `todo` | `in_progress` | `in_review` | `done` · Priority: `none` | `low` | `medium` | `high` | `urgent` · Type: `bug` | `task` | `feature` | `epic` | `story`

`estimate` is an integer story-point value from 0–100 (`null` = unestimated). `completedAt` is set automatically when `status` changes to `done` and cleared when it leaves `done` (never sent directly). Every list/detail item also carries a `blocked` boolean (true when any active `blocks` link targets the issue — see [Issue dependencies](#issue-dependencies)).

### POST /workspace/:workspaceId/issues
`workspaceWriteLimiter` · `member`.

```json
{
  "title": "Fix login race",
  "description": "Optional description",
  "status": "todo",
  "priority": "high",
  "type": "bug",
  "estimate": 3,
  "assigneeId": "uuid-of-workspace-member",
  "labelIds": ["uuid-of-workspace-label"]
}
```

All fields except `title` are optional. The assignee must be a member of the workspace; every `labelIds` entry must be a label that belongs to the workspace; `estimate` must be `null` or an integer in `[0, 100]`. `201` — the created issue; also writes `activity_log` entries: `created`, plus `label_added` per label and `assigned` (`{ from: null, to: assigneeId }`) if provided.

### GET /workspace/:workspaceId/issues
`workspaceReadLimiter` · `member`.

Query params (all optional):

| Param | Type | Notes |
|---|---|---|
| `status` | enum | filter by status |
| `priority` | enum | filter by priority |
| `type` | enum | filter by type (`bug`/`task`/`feature`/`epic`/`story`) |
| `assigneeId` | uuid | filter by assignee |
| `labelId` | uuid | filter by label (must belong to the workspace) |
| `search` | string ≤ 200 | Postgres full-text search on title/description (`websearch_to_tsquery`: `"quotes"`, `OR`, `-negation`) **or** substring match (`ILIKE`, via GIN trigram index) — see `apps/api/migrations/manual_search_vector.sql` |
| `estimateMin` / `estimateMax` | int 0–100 | estimate range filter; providing either implies "estimated" (null estimates excluded) |
| `dueAfter` / `dueBefore` | ISO date | due-date range filter (also accepted on the board) |
| `limit` | int 1–100 | default `50` |
| `offset` | int ≥ 0 | default `0` |

`200` — `{ items: Issue[], total, limit, offset }`, sorted newest first. Each item includes a `labels` array of `{ id, name, color }`, plus `type`, `estimate`, `completedAt`, and `blocked`.

### GET /workspace/:workspaceId/issues/export/:format
`workspaceReadLimiter` · `member`.

Exports the issues matching exactly the same filter params as the list endpoint above (status, priority, type, assigneeId, labelId, search, estimateMin/estimateMax, dueAfter/dueBefore — `limit`/`offset` are ignored). **Must be requested at `/issues/export/:format`** (the literal segment wins over `:issueRef` because this route is registered before it).

`:format` is one of:

| Format | Content-Type | Body |
|---|---|---|
| `csv` | `text/csv; charset=utf-8` | RFC-4180 quoted CSV with a header row (`id`, `key`, `title`, `description`, `status`, `priority`, `type`, `estimate`, `assignee`, `labels`, `createdAt`, `updatedAt`, `completedAt`); cell values are formula-injection-guarded (a `'` prefix is added to values starting `=`, `+`, `-`, `@`) |
| `json` | `application/json; charset=utf-8` | JSON array of the exported rows |
| `markdown` | `text/markdown; charset=utf-8` | `- [ ]`/`[~]`/`[x]` task checklist grouped by status |

Labels are joined as a comma-separated name list; the assignee as their display name. `200` — the file streamed as a `Content-Disposition: attachment; filename="nimbus-<workspace-slug>-issues-<YYYY-MM-DD>.<ext>"` download (raw body, not the `ApiResponse` envelope). `400` if the format is invalid or the result exceeds 10 000 issues.

### GET /workspace/:workspaceId/issues/:issueRef
`workspaceReadLimiter` · `member`.

`:issueRef` is either the issue UUID **or** its per-workspace key (`NB-123`, `NB-456`, …). `200` — the issue with `creator`, `assignee`, and `labels` (`{ id, name, color }[]`) resolved. `404` if not found in this workspace.

### GET /workspace/:workspaceId/issues/:issueRef/activity
`workspaceReadLimiter` · `member`.

Pagination query params:

| Param | Type | Notes |
|---|---|---|
| `limit` | int 1–100 | default `50` |
| `offset` | int ≥ 0 | default `0` |

`200` — `{ items: ActivityEntry[], total, limit, offset }`, newest first (stable tiebreak on `id`). Each entry: `{ id, issueId, action, meta, createdAt, user: { id, name } }`. Actions: `created` · `updated` · `status_changed` · `assigned` (`{ from, to }`) · `unassigned` (`{ from, to: null }`) · `label_added` / `label_removed` (`{ labelId, labelName }`). `404` if the issue is not in this workspace.

### PATCH /workspace/:workspaceId/issues/:issueRef
`workspaceWriteLimiter` · `member`.

Partial update — any of `title`, `description`, `status`, `priority`, `type`, `estimate` (null clears), `assigneeId` (null to unassign), `labelIds` (full desired set — **replace semantics**; `[]` clears all labels, omitting the field leaves labels untouched). `200` on success; `404` if not found. Status/assignee/label changes also write `activity_log` entries: `status_changed`, `assigned`, `unassigned` (when the assignee is removed), `updated`, and `label_added` / `label_removed` with `{ labelId, labelName }` meta. Setting `status` to `done` stamps `completedAt` (and clears it when leaving `done`).

### DELETE /workspace/:workspaceId/issues/:issueRef
`workspaceWriteLimiter` · `member`.

`200` on success; `404` if not found. The issue's links are removed with it (manual FK cascade, no transactions).

## Issue dependencies

Mounted at `/workspace/:workspaceId/issues/:issueRef/links`. All require `member`. A link is a directed edge with `type` ∈ `blocks` | `related` | `duplicates`; each edge is stored both ways (`source → target` and the implicit reverse), so `blocks` always pairs with a reverse `blocked_by`.

### GET /workspace/:workspaceId/issues/:issueRef/links
`workspaceReadLimiter` · `member`.

`200` — the issue's dependencies grouped by direction: `{ blockedBy: Issue[], blocks: Issue[], related: Issue[], duplicates: Issue[] }` — each a minimal issue ref (`id`, `key`, `title`, `status`, `priority`). `404` if the issue is not in this workspace.

### POST /workspace/:workspaceId/issues/:issueRef/links
`workspaceWriteLimiter` · `member`.

```json
{ "targetIssueId": "uuid-of-another-issue", "type": "blocks" }
```

`type` ∈ `blocks` | `related` | `duplicates` (`ISSUE_LINK_TYPES`); a `blocked_by` request is normalized into the reversed `blocks` link. The target must exist in the workspace. `201` — `{ link: { id, sourceIssueId, targetIssueId, type, createdAt }, reversed }` where `reversed` is the implicit inverse link created for `related`/`duplicates` (both directions) and for `blocks` (the counterpart `blocked_by`). Self-links are rejected (`400`); creating a cycle is rejected (`409` — a 20-hop BFS from the target back to the source); a duplicate link pair is rejected (`409`). Emits `issue.link.added`.

### DELETE /workspace/:workspaceId/issues/:issueRef/links/:linkId
`workspaceWriteLimiter` · `member`.

Removes the link (only the member who created it or an admin — creator-or-admin check). If the link is a `blocks` edge, the target issue is unblocked and an `issue.unblocked` realtime event is published. `200` — the deleted link plus `removedReversedIds`; emits `issue.link.removed`. `403` for non-creator/non-admin; `404` if not found.

### PATCH /workspace/:workspaceId/issues/reorder
`workspaceWriteLimiter` · `member`.

Reorders issues within one status column. **Must be requested at `/issues/reorder`** (the literal segment wins over `:issueRef` because this route is registered first). Request body:

```json
{
  "status": "todo",
  "orderedIds": ["uuid-a", "uuid-b", "uuid-c"]
}
```

`orderedIds` lists every issue of that status, in the order the client wants them. Each position is rewritten from its index in the list (issues not in the list keep their position). `200` on success; `400` if the status is invalid or an id isn't a UUID; `404` if an issue in the list doesn't belong to the workspace. `position` is a per-status column integer — duplicates are tolerated (list ordering breaks ties with `createdAt DESC`), and a full-column reorder normalizes them.

### PATCH /workspace/:workspaceId/issues/bulk
`workspaceWriteLimiter` · **`admin`** (owner included).

Applies one bulk action to up to 50 issues in a single request (roadmap #11). **Must be requested at `/issues/bulk`** (the literal segment wins over `:issueRef` because this route is registered before it). Request body:

```json
{
  "issueIds": ["uuid-a", "uuid-b"],
  "action": { "kind": "delete" }
}
```

`issueIds` — 1–50 UUIDs, no duplicates, all must belong to the workspace (`400` otherwise). `action` is a discriminated union:

| `kind` | payload | effect |
|---|---|---|
| `delete` | — | Permanently deletes the issues (manual FK cascade over comments, activity, watchers, notifications, sprint memberships — no transactions). |
| `status` | `status`: one of `todo` / `in_progress` / `in_review` / `done` | Moves issues into the column, appended to its bottom with sequential positions. Writes `status_changed` activity + watcher notifications. |
| `priority` | `priority`: `none` / `low` / `medium` / `high` / `urgent` | Scalar update + `updated` activity. |
| `assign` | `assigneeId`: UUID or `null` | Validates the assignee is a workspace member; writes `assigned` / `unassigned` activity, adds watchers, notifies the new assignee. |
| `labels` | `labelIds`: UUID array (≤25) | Replace semantics — the desired set is applied to every issue. Writes `label_added` / `label_removed` activity with `{ labelId, labelName }`. |
| `sprint` | `sprintId`: UUID or `null` | Moves issues into a sprint (`null` = backlog). |

`200` — `{ deleted: n }` for `delete`, `{ updated: n }` otherwise. `400` on validation errors, unknown issues, invalid assignee/labels/sprint; `403` for non-admin members. Per-issue `issue.updated` / `issue.deleted` realtime events are published so open boards reconcile live.

## Labels

Mounted at `/workspace/:workspaceId/labels`. Reads require `member`, writes require `admin`. Label names are unique per workspace (case-insensitive check + DB unique index on `(workspace_id, name)`); `color` is a `#rrggbb` hex string.

### POST /workspace/:workspaceId/labels
`workspaceWriteLimiter` · `admin`.

```json
{ "name": "bug", "color": "#d73a4a" }
```

`name`: 1–50 chars (trimmed); `color`: hex like `#ff0000`. `201` — the created label; `409` if the name is already used in this workspace.

### GET /workspace/:workspaceId/labels
`workspaceReadLimiter` · `member`.

`200` — array of `{ id, workspaceId, name, color }`, sorted by name.

### GET /workspace/:workspaceId/labels/:labelId
`workspaceReadLimiter` · `member`.

`200` — the label. `404` if not found in this workspace.

### PATCH /workspace/:workspaceId/labels/:labelId
`workspaceWriteLimiter` · `admin`.

```json
{ "name": "bug-fix", "color": "#0e8a16" }
```

Partial update — `name` and/or `color`. `200` on success; `404` if not found; `409` if the new name collides.

### DELETE /workspace/:workspaceId/labels/:labelId
`workspaceWriteLimiter` · `admin`.

Deletes the label and its `issue_labels` rows (manual cascade, no transactions). `200` on success; `404` if not found.

## Templates

Mounted at `/workspace/:workspaceId/templates`. Reads and `apply` require `member`; create/update/delete require `admin`. Template names are unique per workspace. `recurrence` is `none` | `daily` | `weekly` | `monthly`; while set, the in-process scheduler materializes the template into a new issue and advances `next_run_at` (missed runs are skipped, never replayed — the next run re-anchors from the due time or from now when more than two intervals overdue). Priority values match issues: `none` | `low` | `medium` | `high` | `urgent`.

### POST /workspace/:workspaceId/templates
`workspaceWriteLimiter` · `admin`.

```json
{
  "name": "Standup notes",
  "title": "Write daily standup notes",
  "description": "Optional markdown",
  "priority": "medium",
  "assigneeId": "uuid-of-workspace-member",
  "labelIds": ["uuid-of-workspace-label"],
  "recurrence": "daily"
}
```

`name`: 1–80 chars (trimmed), unique per workspace; `title`: 1–200; everything else optional. `assigneeId` must be a workspace member; every `labelIds` entry must belong to the workspace. When `recurrence` is set, `next_run_at` seeds from the next occurrence. `201` — the created template; `409` if the name is already used in this workspace.

### GET /workspace/:workspaceId/templates
`workspaceReadLimiter` · `member`.

`200` — array of `{ id, workspaceId, name, title, description, priority, assigneeId, labelIds, recurrence, nextRunAt, createdById, createdAt, updatedAt }`, sorted by name. `nextRunAt` is `null` while `recurrence` is `none`.

### POST /workspace/:workspaceId/templates/:templateId/apply
`workspaceWriteLimiter` · `member`.

Materializes the template into a new issue: next issue number, `todo` status at the end of the column, template title/description/priority/labels, assignee drift-corrected (dropped if no longer a member) and deleted labels filtered. Also writes `activity_log` entries and publishes `issue.created` + `template.applied`. `201` — the created issue.

### PATCH /workspace/:workspaceId/templates/:templateId
`workspaceWriteLimiter` · `admin`.

Partial update of any `create` field (at least one required). When `recurrence` changes: to `none` → `next_run_at` cleared; otherwise re-anchored from now. `200` — the updated template; `404` if not found; `409` if the new name collides.

### DELETE /workspace/:workspaceId/templates/:templateId
`workspaceWriteLimiter` · `admin`.

Removes the template (issues already created from it are kept). `200` on success; `404` if not found.

## Saved views

Mounted at `/workspace/:workspaceId/views`. All require `member`. A view is a named, reusable snapshot of the board's filters. Names are unique per workspace per owner. Views are **shared** (visible to all members) or **private** (owner only); the board always lists shared views first, then the current member's private views.

### GET /workspace/:workspaceId/views
`workspaceReadLimiter` · `member`.

`200` — array of `{ id, workspaceId, ownerId, name, filters, shared, createdAt, updatedAt }` — every shared view plus the current member's own views, sorted by name. `filters` is the saved filter object (status, priority, type, assigneeId, labelId, search, dueAfter/dueBefore, estimateMin/estimateMax — sprint scope and pagination are never saved).

### POST /workspace/:workspaceId/views
`workspaceWriteLimiter` · `member`.

```json
{
  "name": "My bugs",
  "filters": { "status": "todo", "type": "bug" },
  "shared": false
}
```

`name`: 1–80 chars (trimmed); `filters`: the board filter object (at least one key required); `shared`: boolean. `201` — the created view; emits `view.created`. `409` if the name collides for this owner in the workspace.

### PATCH /workspace/:workspaceId/views/:viewId
`workspaceWriteLimiter` · `member`.

Partial update of `name`, `filters`, and/or `shared`. A private view may be updated by its owner; a shared view by its owner or an admin (`canManageView`). `200` — the updated view; emits `view.updated`. `403` if not permitted; `404` if not found.

### DELETE /workspace/:workspaceId/views/:viewId
`workspaceWriteLimiter` · `member`.

Same ownership rules as PATCH. `200` on success; emits `view.deleted`. `403` if not permitted; `404` if not found.

## Analytics

### GET /workspace/:workspaceId/analytics
`workspaceReadLimiter` · `member`.

`200` — the workspace analytics snapshot computed from issues:

```json
{
  "overview": {
    "total": 42, "open": 31, "done": 11,
    "completionRate": 0.26, "avgCycleTimeDays": 3.4, "openEstimateTotal": 18
  },
  "distributions": {
    "status": { "todo": 12, "in_progress": 10, "in_review": 9, "done": 11 },
    "priority": { "high": 5, "medium": 20, "low": 17 },
    "type": { "bug": 9, "task": 30, "feature": 3 },
    "label": { "<labelName>": 7 }
  },
  "workload": [{ "userId": "uuid", "name": "Alice", "count": 4, "estimateTotal": 12 }],
  "velocity": [{ "week": "2026-W33", "completed": 5, "estimateTotal": 16 }],
  "burndown": { "dates": ["2026-08-17", "2026-08-18"], "ideal": [20, 10], "actual": [20, 12] }
}
```

`overview.avgCycleTimeDays` is the mean days from `createdAt` → `completedAt` across done issues (`completedAt` falls back to `updatedAt`); `openEstimateTotal` sums estimates of non-done issues. `workload` is per assignee (only non-done issues; unassigned issues are counted under `null`). `velocity` covers the last 8 ISO weeks (each `week` is `TO_CHAR(completedAt, 'IYYY-"W"IW')`, e.g. `2026-W33`). `burndown` is `null` unless a sprint is active; then `dates` spans the sprint (daily), `ideal` is the linear remaining-points line and `actual` the realized remaining points per day (based on `completedAt` within the sprint).

## Comments

Mounted at `/workspace/:workspaceId/issues/:issueRef/comments`. All require `member`. Replies are single-level (Linear-style): a reply to a reply collapses onto the root comment, so `parentCommentId` only ever points at a top-level comment. Deleting a root comment also deletes its replies (manual cascade, no transactions — children are restored if the parent delete fails).

### GET /workspace/:workspaceId/issues/:issueRef/comments
`workspaceReadLimiter` · `member`.

Pagination query params:

| Param | Type | Notes |
|---|---|---|
| `limit` | int 1–100 | default `50` |
| `offset` | int ≥ 0 | default `0` |

`200` — `{ items: Comment[], total, limit, offset }`, oldest first (stable tiebreak on `id`) so the client can build a flat thread. Each item: `{ id, issueId, authorId, body, parentCommentId, createdAt, updatedAt, author: { id, name } }`. `parentCommentId` is `null` for top-level comments. `404` if the issue is not in this workspace.

### POST /workspace/:workspaceId/issues/:issueRef/comments
`workspaceWriteLimiter` · `member`.

```json
{ "body": "Shipping in v2", "parentCommentId": null }
```

`body`: 1–1000 chars (trimmed). `parentCommentId` optional; when given it must be a comment on the same issue, and replies-to-replies are normalized to the root. `201` — the created comment with `author` resolved; also emits `comment.created`. `400` if the parent is invalid; `404` if the issue is not in this workspace.

### PATCH /workspace/:workspaceId/issues/:issueRef/comments/:commentId
`workspaceWriteLimiter` · `member`.

```json
{ "body": "Shipping in v2.1" }
```

Only the author can edit. `200` — the updated comment with `author` resolved; emits `comment.updated`. `403` for non-authors; `404` if the comment or issue is not in this workspace.

### DELETE /workspace/:workspaceId/issues/:issueRef/comments/:commentId
`workspaceWriteLimiter` · `member`.

The author or an admin can delete. Deleting a root comment removes its replies too. `200` — the deleted comment plus `deletedCommentIds: string[]` (the comment and any replies); emits `comment.deleted`. `403` for non-author/non-admin; `404` if not found.

## Watchers

Mounted at `/workspace/:workspaceId/issues/:issueRef/watchers`. All require `member`. Watching opts a member into `commented`/`status_changed` notifications. Creator, assignee, commenters, and anyone @-mentioned are auto-watched (idempotent, best-effort — notification failures never fail the underlying write); members can also watch/unwatch manually.

### GET /workspace/:workspaceId/issues/:issueRef/watchers
`workspaceReadLimiter` · `member`.

`200` — `{ items: { id, name }[], watching }` — the watching member names (sorted) plus whether the current member watches. `404` if the issue is not in this workspace.

### GET /workspace/:workspaceId/issues/:issueRef/watchers/me
`workspaceReadLimiter` · `member`.

`200` — `{ watching: boolean }` for the current member.

### POST /workspace/:workspaceId/issues/:issueRef/watchers
`workspaceWriteLimiter` · `member`.

Adds the current member as a watcher (idempotent). `200` — `{ watching: true }`. `404` if the issue is not in this workspace.

### DELETE /workspace/:workspaceId/issues/:issueRef/watchers
`workspaceWriteLimiter` · `member`.

Removes the current member (idempotent). `200` — `{ watching: false }`. `404` if the issue is not in this workspace.

## Notifications

Mounted at `/notifications` (user-scoped — no workspace segment; `authMiddleware` only). Every notification points at an issue, and a `notification.created` realtime event is delivered only to the recipient's sockets via `targetUserId`.

### GET /notifications
`workspaceReadLimiter` · `auth`.

Query params:

| Param | Type | Notes |
|---|---|---|
| `limit` | int 1–100 | default `50` |
| `offset` | int ≥ 0 | default `0` |
| `unreadOnly` | `"true"` \| `"false"` | omit for all |

`200` — `{ items: Notification[], total, unreadCount, limit, offset }`, newest first. Each item joins the issue, workspace, and actor: `{ id, type, data, readAt, createdAt, issueId, issueNumber, issueTitle, workspaceId, workspaceSlug, workspaceName, actorId, actorName }`. `type` ∈ `assigned | mentioned | status_changed | commented`; `data` carries type-specific context (e.g. `{ from, to }` for `status_changed`).

### PATCH /notifications/:notificationId/read
`workspaceWriteLimiter` · `auth`.

Marks one of the current user's notifications read. `200` — `{ id, readAt }`. `404` if the notification does not belong to the user.

### PATCH /notifications/read-all
`workspaceWriteLimiter` · `auth`.

Marks every unread notification of the current user read. `200` — `null`.

## Notification side effects

Notifications and watchers are emitted as best-effort side effects (each idempotent, wrapped so a failure never fails the primary request):

| Trigger | Auto-watch | Notifications |
|---|---|---|
| Issue created | creator, assignee | `assigned` → assignee; `mentioned` → anyone `@name`-mentioned in title/description |
| Issue updated | newly-assigned member (and the actor) | `assigned` → new assignee; `status_changed` → all watchers (data `{ from, to }`); `mentioned` → anyone newly `@name`-mentioned |
| Comment created | commenter | `commented` → all watchers; `mentioned` → anyone `@name`-mentioned in the body |

Mentions are matched case-insensitively against workspace member names with word boundaries (so `@alex` never matches `@alexandra`); the actor never notifies themself.

## Realtime events

WebSocket endpoint: `ws://<api-host>/` (upgrade on the same HTTP server; any path is accepted, the dashboard connects to `/ws`). The handshake authenticates via the `accessToken` httpOnly cookie and rejects requests whose `Origin` is not in `WEB_APP_ORIGIN` (CSWSH protection) — so the dashboard's origin (dev: `http://localhost:3003`, served through the Vite proxy) must be listed there for realtime to work.

Client → server messages are control-only. Subscribe to workspaces:

```json
{ "type": "subscribe", "workspaceIds": ["<uuid>", "..."] }
```

Only workspaces the caller is a member of are subscribed (verified against `workspace_members`). Up to 50 ids per message; oversized frames, message floods, and too many connections are rejected (16 KB `maxPayload`, 60 msg/min per socket, 5 connections per user).

Server → client events arrive as `{ "type": "<event type>", "data": {...} }` — the `data` payload is the affected DB row (full row, no nested relations).

| Event | Emitted when | Payload (`data`) | Delivery |
|---|---|---|---|
| `issue.created` | issue created | issue row | broadcast |
| `issue.updated` | issue updated (incl. status/assignee/labels) | issue row | broadcast |
| `issue.deleted` | issue deleted | deleted issue row | broadcast |
| `comment.created` | comment created | comment row with `author` | broadcast |
| `comment.updated` | comment updated | comment row with `author` | broadcast |
| `comment.deleted` | comment deleted | deleted comment row + `deletedCommentIds` | broadcast |
| `notification.created` | a notification inserted for a user | notification row with `actorName` | targeted to the recipient only |
| `label.created` | label created | label row | broadcast |
| `label.updated` | label updated | label row | broadcast |
| `label.deleted` | label deleted | deleted label row | broadcast |
| `member.added` | user joined via invite | membership row | broadcast |
| `member.roleChanged` | member role changed | membership row | broadcast |
| `member.removed` | member removed | membership row | targeted to removed user, then broadcast to remaining members |
| `template.created` | template created | template row | broadcast |
| `template.updated` | template updated | template row | broadcast |
| `template.deleted` | template deleted | deleted template row | broadcast |
| `template.applied` | template materialized into an issue (manual apply or recurrence scheduler) | `{ templateId, issue }` | broadcast |
| `issue.link.added` | a dependency link created | link row | broadcast |
| `issue.link.removed` | a dependency link deleted | deleted link row + `removedReversedIds` | broadcast |
| `issue.unblocked` | a `blocks` link targeting the issue was removed | `{ issueId, blockedByIssueId }` | broadcast |
| `view.created` | saved view created | view row | broadcast |
| `view.updated` | saved view updated | view row | broadcast |
| `view.deleted` | saved view deleted | deleted view row | broadcast |
| `workspace.created` | workspace created | workspace row | targeted to creator only |
| `workspace.updated` | workspace renamed | workspace row | broadcast |
| `workspace.deleted` | workspace deleted | deleted workspace row | broadcast, then all subscriptions for it are dropped |

Server-side cleanup: removed members and deleted workspaces are unsubscribed automatically (`member.removed`, `workspace.deleted`), so clients never keep receiving events for resources they no longer have access to.

## Environment variables

Loaded from `apps/api/.env` then `apps/api/.env.local` (in that order); boot fails if a required variable is missing.

| Variable | Required | Default | Purpose |
|---|---|---|---|---|
| `DATABASE_URL` | yes | — | Neon Postgres connection |
| `JWT_ACCESS_SECRET` | yes | — | signs access tokens (15m); ≥32 chars required in production |
| `JWT_REFRESH_SECRET` | yes | — | signs refresh tokens (7d); ≥32 chars required in production |
| `PORT` | no | `4000` | API port |
| `NODE_ENV` | no | `development` | runtime environment |
| `REDIS_URL` | no | — | rate-limit store (in-memory fallback in dev; **required** in production) |
| `WEB_APP_ORIGIN` | no | `http://localhost:3000` | comma-separated CORS allowlist; must be set explicitly in production |
| `TRUST_PROXY` | no | `false` | set `"true"` only behind a proxy that overwrites `X-Forwarded-For`; must be set explicitly in production |
| `RESEND_API_KEY` | dev: no / prod: yes | — | Resend API key for transactional email. In development, omitting it logs verification/reset links to the API console instead of sending. |
| `EMAIL_FROM` | dev: no / prod: yes | — | verified Resend sender (e.g. `"Nimbus <no-reply@yourdomain.com>"`); required in production |

In production the API fails fast at boot unless `WEB_APP_ORIGIN`, `TRUST_PROXY`, `REDIS_URL`, `RESEND_API_KEY`, and `EMAIL_FROM` are set and both JWT secrets are ≥32 characters.

See [apps/api/.env.example](../apps/api/.env.example) for the template.
