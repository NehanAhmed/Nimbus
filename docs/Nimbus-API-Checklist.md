# Nimbus — 15 Day Build Plan

> Status: backend API (Days 1–6) is implemented, including labels and label assignment; realtime backend (Day 9–10 server side) and full-text search backend (Day 12 server side) are implemented. Frontend auth (Day 1–2 client side, spec `04-authetication-system.md`) and frontend workspace management (list/create/detail/settings + sidebar workspace switcher) are implemented in `apps/dashboard`. Kanban board UI with drag-and-drop between columns (dnd-kit, optimistic with rollback), client-side realtime consumption (transport, cache sync, navigation guard, connection indicator), issue search/filter UI, and the per-issue activity feed are all implemented in `apps/dashboard`; only deploy items remain open. Email verification & password reset (Day 16, spec `05-email-verification-password-reset.md`) are implemented backend + dashboard. Invite by email (#13) and issue templates + recurrence (#14) are implemented backend + dashboard (specs `06-invite-by-email.md`, `07-templates-recurrence.md`). The P2 batch is complete backend + dashboard: issue types + estimates (#15), dependencies (#16), saved views (#18), analytics (#20), and issue export (#17).

## Day 1–2: Auth System
- [x] User signup/login with JWT + httpOnly cookies
- [x] Password hashing, session handling, protected routes
- [x] Dedicated `POST /auth/refresh` with rotating refresh tokens (see [API.md](API.md))
- [x] Frontend auth UI + session wiring (dashboard: `/auth/register`, `/auth/login`, route guards, single-flight 401→refresh retry, sidebar real user + logout — spec `04-authetication-system.md`)

## Day 3–4: Workspaces & Team Invites
- [x] Create workspace, generate invite link
- [x] Join workspace, assign roles (owner/admin/member)
- [x] Role-based access checks on core routes
- [x] Frontend workspace management (dashboard: list on `/`, create at `/workspaces/new`, detail + settings at `/workspaces/:slug[/settings]`, sidebar workspace switcher)

## Day 5–6: Issues — Core CRUD
- [x] Create, edit, delete issues
- [x] Status, priority, assignee fields
- [x] Labels and label assignment (label CRUD, `labelIds` on create/update, `labelId` filter, `labels` in responses)

## Day 7–8: Kanban Board UI
- [x] Board view grouped by status
- [x] Drag-and-drop between columns (dnd-kit; status persists via `PATCH`, intra-column reorder via `PATCH /workspace/:workspaceId/issues/reorder` writing the per-column `position` — see [API.md](API.md))
- [x] Issue detail view/modal

## Day 9–10: Realtime Sync
- [x] WebSocket server setup (auth'd upgrade, heartbeat, subscription layer — see [API.md](API.md))
- [x] Redis pub/sub for cross-instance broadcast (issue/label/member/workspace events)
- [x] Live updates across connected clients (dashboard: shared socket with reconnect + backoff, session-expiry recovery, server-subscription sync from the workspace list, event→TanStack Query cache sync in `apps/dashboard/src/features/realtime/`, RealtimeGuard navigation, sidebar connection indicator)

## Day 11: Optimistic Updates
- [x] Instant UI updates on drag (cards move immediately; issue *edit* stays dialog-confirmed via `useUpdateIssue`)
- [x] Rollback on failed request (cache snapshot restored + error toast)

## Day 12: Search
- [x] Postgres full-text search on issue title/description (`search_vector` generated column + GIN index; manual migration)
- [x] Search bar with debounced query (frontend) — debounced search input plus priority/assignee/label filters on the board (`useDebounce`, filters serialized into `IssueFilters.search`)

## Day 13: Activity Log
- [x] Track status changes, reassignments, edits (backend: `GET /workspace/:workspaceId/issues/:issueRef/activity` + write-side logging for created/updated/status/assignee/labels)
- [x] Display activity feed per issue (`ActivityFeed` on the issue detail page with per-action humanized sentences + relative timestamps)

## Comments (backend)
- [x] Threaded comments on issues (single-level replies; `issue_comments` table + migration `20260813065525_handy_forgotten_one`)
- [x] `GET/POST /issues/:issueRef/comments`, `PATCH/DELETE /issues/:issueRef/comments/:commentId` with author/admin guards and `comment.created/updated/deleted` realtime events
- [x] Frontend: comment thread UI on the issue detail page

## Watchers + Notifications + Mentions (#6/#7)
- [x] `issue_watchers` + `notifications` tables (migration `20260813081355_public_next_avengers`)
- [x] Auto-watch on create/assign/comment/mention; manual `GET/POST/DELETE /issues/:issueRef/watchers` (+ `/watchers/me`)
- [x] User-scoped notifications: `GET /notifications` (paginated, `unreadOnly`), `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`
- [x] Notification types `assigned | mentioned | status_changed | commented` with server-side `@name` mention parsing (case-insensitive, word-boundary); actor never self-notifies; side effects are idempotent + best-effort
- [x] Realtime: `notification.created` delivered only to the recipient via `targetUserId`
- [x] Frontend: notification bell (badge + dropdown, mark-read on open, link to issue) in the dashboard header; Watch/Watching button with count on the issue detail page; `notification.created` → cache invalidation

## Day 14: Polish
- [x] Empty states, loading states, error handling (skeletons, `Empty` cards, destructive alerts with retry across board/issue/labels pages)
- [x] Responsive layout pass (board grid `sm:2 / xl:4`, detail layout `lg:grid-cols-[1fr_20rem]`, wrapping header/filter rows)
- [x] Basic accessibility check (aria-labels on icon-only controls, focus-visible rings, icon `aria-hidden`, reduced-motion respect via `useReducedMotion`)

## Day 15: Deploy & Test
- [ ] Deploy frontend (Vercel), backend (Railway), DB (Neon)
- [ ] End-to-end smoke test of core flows
- [ ] Final bug pass

## Day 16: Email Verification & Password Reset
- [x] Email verification on register (one-time token, SHA-256 hashed at rest, 24h TTL in `auth_tokens`) + link via Resend (dev: console fallback)
- [x] `POST /auth/verify-email` (consume token, mark verified, idempotent re-verify)
- [x] Login gate: unverified → `403` + `details.code: "EMAIL_NOT_VERIFIED"`, no cookies
- [x] `POST /auth/resend-verification` (existing + unverified only; uniform 200; 3/min)
- [x] `POST /auth/forgot-password` (always 200; reset link only to verified accounts; 60m TTL; 3/min)
- [x] `POST /auth/reset-password` (rejects password reuse, revokes sessions, consumes token)
- [x] `PATCH /auth/profile` email change → un-verifies + re-emails verification link
- [x] `change-password` purges outstanding password-reset tokens
- [x] Existing accounts backfilled to verified in migration
- [x] Frontend: `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password` pages; login routes 403 into verify flow; register shows check-your-inbox; profile shows verification status + resend

## Due Dates + Calendar (#8)
- [x] `startDate`/`dueDate` on issues (withTimezone timestamps) + migration; overdue flag on the dashboard
- [x] Frontend: due-date picker + calendar on the issue detail page

## Sprints (#9)
- [x] `sprints` + `sprint_issues` tables, at most one active sprint per workspace (partial unique index)
- [x] Sprint CRUD + `POST/DELETE /issues/:issueRef/sprint` membership + `sprint.issue.added/removed` realtime events
- [x] Frontend: sprint board tabs (backlog / active sprint), sprint switcher, add-to-sprint

## Avatars (#12)
- [x] `users.avatar_url`/`avatar_file_id` (migration `20260817150613_add_user_avatars`) + `avatarUrl` in user responses
- [x] ImageKit service (optional, all-or-nothing config); `POST/DELETE /auth/me/avatar` (uploadLimiter 10/min; MIME allowlist png/jpeg/webp/gif, ≤3 MB decoded)
- [x] `avatarUrl` surfaced in member list, comment author, activity actor, audit actor
- [x] Frontend: profile upload/remove, sidebar `NavUser` avatar, members list, board cards + drag ghost, comments, activity feed

## Audit Log (#10)
- [x] `workspace_audit_log` table (migration `20260818070526_add_workspace_audit_log`) — workspace-scoped, distinct from issue `activity_log`
- [x] Best-effort write-side logging via `helpers/audit.helper.ts`: workspace_created/renamed, member_joined/role_changed/removed, invite_created/revoked, label_deleted
- [x] `GET /workspace/:workspaceId/audit` (admin-gated, paginated newest-first, actor `{ id, name, avatarUrl }`)
- [x] Frontend: `WorkspaceAuditLog` card on the workspace settings page (admin/owner only, humanized sentences + relative timestamps + load more)

## Bulk Issue Operations (#11)
- [x] `PATCH /workspace/:workspaceId/issues/bulk` (admin-gated, `bulkIssuesSchema` discriminated union in `@nimbus/types`; registered before `/:issueRef`; ≤50 ids, no duplicates)
- [x] Actions: `delete` (manual FK cascade), `status` (CASE update + bottom-of-column positions, `status_changed` activity + watcher notifications), `priority` (scalar + `updated`), `assign` (member check, `assigned`/`unassigned` + watchers/notification), `labels` (uniform replace, `label_added`/`label_removed` activity), `sprint` (insert-then-delete membership swap)
- [x] No-transaction discipline: insert-then-delete with compensation for labels/sprint ops; per-issue `issue.updated`/`issue.deleted` realtime events
- [x] Frontend: `useIssueSelection` + card checkboxes (no navigation on checkbox click), `BulkActionBar` (status/priority/assignee/labels/sprint selects + two-step delete confirm), `useBulkUpdateIssues` mutation with cache invalidation; selection UI gated to admin/owner

## Invite by Email (#13)
- [x] `workspace_invites.email`/`invitee_id` columns + `acceptInviteSchema` (migration `20260818082912_email_invites_issue_templates`)
- [x] `POST /workspace/:workspaceId/invite` with `email`: auto-provision unknown users (derived unique name, `INVITE_PENDING_PASSWORD_HASH` sentinel), 409 on existing member, compensation delete on insert failure, token never returned for email invites
- [x] Invite link emailed via Resend (`accept-invite` for new accounts, `join` for existing); `emailLimiter` stacked on the invite route
- [x] `POST /auth/accept-invite` (public): bcrypt token check, sentinel-hash gate (400), retry-safe update-user → insert-membership → delete-invite with compensation; issues session cookies, publishes `member.added`, audits `member_joined`
- [x] Frontend: email field + sent state in create-invite dialog, public `/accept-invite` page (signs in, navigates to joined workspace), `acceptInvite` in auth-context, invite rows show target email

## Issue Templates + Recurrence (#14)
- [x] `issue_templates` table (unique `(workspace_id, name)`, `next_run_at` index; migration `20260818082912_email_invites_issue_templates`) + shared `createIssueTemplateSchema`/`updateIssueTemplateSchema` + `RECURRENCE_FREQUENCIES`
- [x] Template CRUD (`GET` member; `POST`/`PATCH`/`DELETE` admin) + `POST /:templateId/apply` (member) materializing an issue with drift-corrected assignee + filtered deleted labels; `template.*` realtime events
- [x] Recurrence scheduler (`jobs/recurrence.ts`): 60s tick + boot catch-up, atomic conditional-claim UPDATE (no advisory locks — stateless neon driver), rollback claim on failure, re-anchor >2× overdue (missed runs skipped, never replayed), wired into `src/index.ts`
- [x] Frontend: templates page + sidebar entry + create/edit dialog (admin-gated), Apply on every card, `template.*` events in realtime cache-sync, "Template" prefill select in the issue dialog

## Issue Types + Estimates (#15)
- [x] `issues.type` (`bug|task|feature|epic|story`, default `task`) + `issues.estimate` (int 0–100, nullable) + `issues.completed_at` (migration `20260819062500_issue_types_estimates`); estimate range constants `ESTIMATE_MIN`/`ESTIMATE_MAX` in `@nimbus/types`
- [x] `createIssueSchema`/`updateIssueSchema` accept `type`/`estimate`; `issueQuerySchema` adds `type` + `estimateMin`/`estimateMax` filters (range implies "estimated"); `completedAt` set on `status → done`, cleared on leaving `done`
- [x] Type/estimate surfaced in list/detail responses + `IssueRow`; estimates sum in analytics workload; completedAt feeds cycle-time, velocity, burndown
- [x] Frontend: type + estimate fields in create/edit dialog, estimate picker + completed-at display on detail, type filter on board, estimate visible on cards

## Issue Dependencies (#16)
- [x] `issue_links` table (`source_issue_id`/`target_issue_id`/`type` `blocks|related|duplicates`, unique `(source,target,type)`; migration `20260819071500_add_issue_links`); `ISSUE_LINK_TYPES` in `@nimbus/types`
- [x] `GET /issues/:issueRef/links` (grouped `{ blockedBy, blocks, related, duplicates }`), `POST` (self-link 400, `blocked_by` normalized into reversed `blocks`, depth-limited 20-hop BFS cycle guard 409, duplicate 409), `DELETE` (creator-or-admin, emits `issue.unblocked` when a `blocks` link leaves)
- [x] `blocked` flag on list/detail responses (`isIssueBlocked` SQL EXISTS); link cleanup on issue delete; realtime events `issue.link.added`/`issue.link.removed`/`issue.unblocked`
- [x] Frontend: dependencies panel on issue detail (grouped add/remove, creator-or-manager guard), blocked badge on cards + detail header, realtime cache-sync handlers

## Saved Views (#18)
- [x] `saved_views` table (`workspace_id`/`owner_id`/`name`/`filters` JSONB/`shared`; unique `(workspace, owner, name)`, index `(workspace, shared)`; migration `20260819072837_add_saved_views`)
- [x] `viewFiltersSchema` (status/priority/type/assigneeId/labelId/search/dueAfter/dueBefore/estimateMin/estimateMax; no sprint scope/limit/offset) + `createViewSchema`/`updateViewSchema` in `@nimbus/types`
- [x] View CRUD (`GET` own+shared member; `POST` member; `PATCH`/`DELETE` owner or admin-for-shared via `canManageView`); `view.created/updated/deleted` realtime events
- [x] Frontend: board Views menu (apply/save current filters dialog, per-view rename/delete for owner/admin), `view.*` events in realtime cache-sync (name-sorted upsert)

## Analytics (#20)
- [x] `GET /workspace/:workspaceId/analytics` (member, read limiter): overview (total/open/done, completion rate, avg cycle time days via `completedAt`→`createdAt` fallback `updatedAt`, open estimate total), status/priority/type/label distributions, workload (per assignee count + estimate, joined users), velocity (last 8 ISO weeks by `completedAt`), burndown (null without active sprint; daily ideal vs actual points)
- [x] Frontend: analytics page + sidebar entry, stat cards, distribution/workload/velocity bars, hand-rolled SVG burndown; analytics cache invalidated by `issue.created/updated/deleted` realtime events

## Issue Export (#17)
- [x] `GET /workspace/:workspaceId/issues/export/:format` (`csv|json|markdown`, member, read limiter; registered before `/:issueRef`) — reuses `buildIssueFilters` (extracted shared helper) so exports honour exactly the board's filters; 10 000-row cap → 400
- [x] CSV: RFC-4180 quoting + formula-injection guard (`'` prefix on `= + - @`); Markdown: GitHub-style task checklist; JSON array; `Content-Disposition` attachment `nimbus-<slug>-issues-<date>.<ext>`
- [x] Frontend: board Export menu (CSV/JSON/Markdown) downloading the current filter set as a blob
