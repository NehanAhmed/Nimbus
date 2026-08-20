# Nimbus P2 Batch — Phase Checkpoint

Implementation order: #15 Types/Estimates → #16 Dependencies → #18 Saved Views → #20 Analytics → #17 Export.
Commit after EACH phase. Delete this file when all phases complete.

## Confirmed Decisions
- Estimate = integer story points, 0–100, nullable (ESTIMATE_MIN/MAX in constants)
- Add `completedAt` column to issues: set on status → done, cleared when leaving done
- Saved views omit sprint `scope` (client-side only)
- Never `drizzle-kit push` (would revert searchVector) — generate + `apply-sql.ts`
- No transactions (neon-http); no new npm packages; charts hand-rolled

## Phase 1 — Types & Estimates (#15) [BACKEND + FRONTEND] — ✅ DONE (commit e4f6971)
- constants.ts: `ISSUE_TYPES` (`bug|task|feature|epic|story`), `ESTIMATE_MIN=0`, `ESTIMATE_MAX=100`
- schemas/issue.ts: `type` (enum, default "task") + `estimate` (coerced int, nullable) on create/update; query filters `type`, `estimateMin`, `estimateMax`; bulk actions `{kind:"type"}`, `{kind:"estimate"}`
- schemas/template.ts: `type` (default "task") + `estimate` (nullable)
- Migration (generate + apply-sql.ts): issues += `type` (text notNull default 'task'), `estimate` (int nullable), `completed_at` (timestamptz nullable); indexes (workspace_id,type) + (workspace_id,completed_at); issue_templates += `type`, `estimate`. Update src/db/schema.ts to match. DO NOT touch searchVector.
- issue.controller.ts: persist type/estimate; completedAt lifecycle (→done set now, leave done clear); filters; list/get select new cols; activity meta for type/estimate
- bulk.controller.ts: type + estimate actions
- template.controller.ts + template.helper.ts: persist/copy type+estimate
- Realtime: no new events (issue.created/updated spread full row)
- Frontend (after DESIGN.md): issues-api.ts IssueSummary/Detail/Input/IssueFilters + FILTER_KEYS; event-types.ts IssueRow + cache-sync.ts patches; type-badge.tsx; board-column.tsx estimate totals; board-page.tsx type filter; issue-dialog.tsx + template-dialog.tsx fields; issue-detail-page.tsx meta; bulk-action-bar.tsx type/estimate
- Verify: turbo lint → check-types → build
- COMMIT

## Phase 2 — Dependencies (#16) [BACKEND + FRONTEND] — ✅ DONE (commit 6cbea13)
- constants.ts: `ISSUE_LINK_TYPES = ["blocked_by","blocks","related","duplicates"]`; WORKSPACE_EVENTS += `issue.link.added`, `issue.link.removed`, `issue.unblocked`
- schemas/issue-link.ts: `createIssueLinkSchema { targetIssueId: uuid, type: enum }`
- Migration: `issue_links` table: id, workspace_id (FK cascade), source_issue_id (FK cascade), target_issue_id (FK cascade), type (text, stored as blocks|related|duplicates after normalization), created_by_id, created_at; unique (source,target,type); indexes (workspace_id,source) + (workspace_id,target)
- link.controller.ts: GET grouped {blockedBy, blocks, related, duplicates} (member); POST (member): no self-link 400, normalize blocked_by → reversed blocks, unique 23505 → 409, depth-limited BFS (≤20) cycle check on blocks → 409; DELETE (member, creator-or-admin), if blocks link publish issue.unblocked
- listIssues += `blocked: boolean` (one IN query); deleteIssue cleans issue_links
- Realtime: publish issue.link.added/removed, issue.unblocked
- Frontend: links-api.ts + hooks (query key ["workspaces",slug,"issues",id,"links"]); issue detail "Dependencies" section + add/remove; blocked indicator on board cards; event-types.ts IssueLinkRow/UnblockedRow; cache-sync.ts invalidate links + issue lists on blocks changes
- Verify + COMMIT

## Phase 3 — Saved Views (#18) [BACKEND + FRONTEND] — ✅ DONE (commit 38f563d)
- schemas/view.ts: viewFiltersSchema (status, priority, type, assigneeId, labelId, search≤200, dueAfter, dueBefore, estimateMin, estimateMax); createViewSchema (name 1–80, shared bool, filters); updateViewSchema all-optional
- Migration: `saved_views`: id, workspace_id (FK cascade), name, owner_id (FK users cascade), filters (jsonb default {}), shared (bool default false), created_at, updated_at; unique (workspace_id, owner_id, name); index (workspace_id, shared)
- view.controller.ts: GET (own+shared, name-sorted), POST (409 on dup), PATCH/DELETE (creator or admin for shared via canManageView); publish view.* events; routes/view.ts registered in app.ts
- Frontend: features/views/ (api, query-keys, use-views); board ViewsMenu dropdown (apply filters, save current filters dialog, per-view rename/delete for owner/admin); event-types.ts SavedViewRow + cache-sync view.created/updated/deleted upserts
- Verify + COMMIT

## Phase 4 — Analytics (#20) [BACKEND + FRONTEND] — ✅ DONE (commit d6bbc14)
- analytics.controller.ts: GET /:workspaceId/analytics (member, workspaceReadLimiter): overview (total/open/done, completion rate, avgCycleTimeDays [completedAt−createdAt, fallback updatedAt], open estimate total), statusDistribution, priorityDistribution, typeDistribution, labelDistribution, workload (by assignee: count + sum estimate, joined users), velocity (last 8 ISO weeks completedAt counts), burndown (null if no active sprint; else sprintId/name/startDate/endDate/totalPoints/ideal[]/actual[] daily)
- routes/analytics.ts + app.ts registration
- Frontend: features/analytics/ api + use-analytics; /workspaces/:workspaceSlug/analytics route + sidebar entry; stat cards, distribution bars, workload mini-bars, velocity bars, hand-rolled SVG burndown; framer-motion subtle; cache-sync invalidate analytics on issue.created/updated/deleted
- Verify + COMMIT

## Phase 5 — Export (#17) [BACKEND + FRONTEND] — ✅ DONE (commit 727bcfb)
- Refactor: extract `buildIssueFilters(workspaceId, parsed)` → helpers/issue.helper.ts (SQL[]); listIssues + export reuse
- helpers/export.helper.ts: toExportRows; CSV (RFC-4180 quoting + formula-injection guard prefix ' on =,+,-,@); Markdown serializer
- export.controller.ts: parse format (csv|json|markdown), parse issueQuerySchema, fetch all (cap 10000 → 400), resolve labels, serialize, Content-Disposition attachment "nimbus-<slug>-issues-<date>.<ext>", correct Content-Type
- Register GET /:workspaceId/issues/export BEFORE /:issueRef route (same trap as reorder/bulk)
- Frontend: issues-api.ts exportIssues (blob + programmatic download); board "Export" button + dropdown (CSV/JSON/Markdown) using current filters
- Verify + COMMIT

## Phase 6 — Docs + Final Verification — ✅ DONE (commit 0a0ba11, pending)
- docs/API.md: issue type/estimate/completedAt + filters; link endpoints; views endpoints; analytics endpoint; export endpoint
- docs/Nimbus-API-Checklist.md: tick #15/#16/#18/#20/#17; docs/FEATURES-ROADMAP.md mark P2 done
- turbo lint → check-types → build; manual smoke
- Smoke test found + fixed two runtime bugs (slipped past lint/type-check/build):
  - analytics.controller.ts: drizzle `count()` renders invalid `count()` → `count(issues.id)`/`count(issueLabels.issueId)`; also clamped `avgCycleTimeDays` ≥ 0 (issues created directly in done got a negative micro-cycle-time)
  - workspace.controller.ts deleteWorkspace: missing cascade for `workspaceCounters` + `sprints` (FKs to workspaces have no ON DELETE CASCADE) → any workspace with issues/sprints 500'd on delete
- DELETE this file when done