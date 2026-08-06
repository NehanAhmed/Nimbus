# Nimbus — 15 Day Build Plan

> Status: backend API (Days 1–6) is implemented, including labels and label assignment; realtime backend (Day 9–10 server side) and full-text search backend (Day 12 server side) are implemented. Frontend auth (Day 1–2 client side, spec `04-authetication-system.md`) and frontend workspace management (list/create/detail/settings + sidebar workspace switcher) are implemented in `apps/dashboard`. Kanban board UI, client-side realtime consumption, search UI, and deploy items remain open.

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
- [ ] Board view grouped by status
- [ ] Drag-and-drop between columns (dnd-kit)
- [ ] Issue detail view/modal

## Day 9–10: Realtime Sync
- [x] WebSocket server setup (auth'd upgrade, heartbeat, subscription layer — see [API.md](API.md))
- [x] Redis pub/sub for cross-instance broadcast (issue/label/member/workspace events)
- [ ] Live updates across connected clients (needs the kanban board client)

## Day 11: Optimistic Updates
- [ ] Instant UI updates on drag/edit
- [ ] Rollback on failed request

## Day 12: Search
- [x] Postgres full-text search on issue title/description (`search_vector` generated column + GIN index; manual migration)
- [ ] Search bar with debounced query (frontend)

## Day 13: Activity Log
- [x] Track status changes, reassignments, edits (backend: `GET /workspace/:workspaceId/issues/:issueId/activity` + write-side logging for created/updated/status/assignee/labels)
- [ ] Display activity feed per issue

## Day 14: Polish
- [ ] Empty states, loading states, error handling
- [ ] Responsive layout pass
- [ ] Basic accessibility check

## Day 15: Deploy & Test
- [ ] Deploy frontend (Vercel), backend (Railway), DB (Neon)
- [ ] End-to-end smoke test of core flows
- [ ] Final bug pass
