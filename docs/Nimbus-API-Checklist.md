# Nimbus — 15 Day Build Plan

> Status: backend API (Days 1–6) is implemented, including labels and label assignment; realtime backend (Day 9–10 server side) and full-text search backend (Day 12 server side) are implemented. Frontend auth (Day 1–2 client side, spec `04-authetication-system.md`) and frontend workspace management (list/create/detail/settings + sidebar workspace switcher) are implemented in `apps/dashboard`. Kanban board UI with drag-and-drop between columns (dnd-kit, optimistic with rollback), client-side realtime consumption (transport, cache sync, navigation guard, connection indicator), issue search/filter UI, and the per-issue activity feed are all implemented in `apps/dashboard`; only deploy items remain open. Email verification & password reset (Day 16, spec `05-email-verification-password-reset.md`) are implemented backend + dashboard.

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
