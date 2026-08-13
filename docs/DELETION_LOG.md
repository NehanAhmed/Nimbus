# Code Deletion Log

## [2026-08-13] Dashboard — intra-column reorder persistence (roadmap feature #2)

Scope: `apps/dashboard`.

### Dead Code Removed
- `apps/dashboard/src/features/issues/queries/use-move-issue.ts` — deleted. Its only
  consumer (`board-page.tsx`) now persists every drop — cross-column and intra-column —
  through the atomic `PATCH /workspace/:ref/issues/reorder` endpoint via the new
  `use-reorder-issue` hook, so a status-only move mutation is no longer used.

### Files Added
- `apps/dashboard/src/features/issues/queries/use-reorder-issue.ts` — optimistic
  reorder mutation (reorders the cached column, patches status on cross-column drops,
  rolls back on failure, invalidates on settle).
- `reorderIssues()` + `ReorderIssuesInput`/`ReorderIssuesResult` in
  `apps/dashboard/src/features/issues/api/issues-api.ts`.

### Impact
- `apps/dashboard/src/pages/board/board-page.tsx` — `handleDragEnd` persists the full
  destination-column order instead of only a status change.
- `apps/dashboard/src/features/issues/hooks/use-board-columns.ts` — `BoardColumnMove`
  gained `orderedIds` (the final column order for the drop).
- Realtime: `issue.reordered` is now consumed client-side (event-types + cache-sync
  refetch); the API event payload now carries `workspaceId` so clients can route it.

### Verification
- `turbo lint`, `turbo check-types`, `turbo build` — green (see roadmap batch).

## [2026-08-07] Dashboard — placeholder board page replaced by real kanban board

Scope: `apps/dashboard`.

### Dead Code Removed
- `apps/dashboard/src/pages/workspaces/workspace-detail-page.tsx` — deleted. It only
  rendered the workspace header plus a "Board coming soon" `Empty` card. The header
  moved into the new board page and the placeholder was replaced by the real four-column
  kanban board.

### Files Added
- `apps/dashboard/src/pages/board/board-page.tsx` — `WorkspaceBoardPage`, now mounted at
  `/workspaces/:workspaceSlug` in `app/router.tsx`.
- `apps/dashboard/src/lib/use-debounce.ts` — shared debounce hook for the board search.

### Impact
- `apps/dashboard/src/pages/board/issue-dialog.tsx` — gained an `initialStatus` prop so
  per-column "Add issue" buttons can preselect the column's status when creating.

### Verification
- `bun run lint`, `bun run check-types` in `apps/dashboard` — both green.

## [2026-08-07] Dashboard — join page no longer uses a React Query mutation

Scope: `apps/dashboard`.

### Reason
The join page fired `POST /workspace/join` from a mount effect via a React
Query mutation guarded by a ref. Under StrictMode the ref workaround leaves the
mutation stuck in `pending` forever (TanStack Query #5341 / #8512): the guard
skips the second `mutate`, but StrictMode destroys the observer the mutation
state lives on, so the 409/404/etc. response never updates `status`.

### Change
- `apps/dashboard/src/pages/join/join-page.tsx` — rewritten to call
  `joinWorkspace` directly in the effect with local `status`/`error` state
  (the maintainer-recommended pattern for mount-time requests). Error/success
  cards and the post-join redirect are unchanged.
- `apps/dashboard/src/features/workspaces/queries/use-join-workspace.ts` —
  deleted (no other consumers).

### Verification
- `bunx tsc --noEmit`, `bunx eslint . --max-warnings 0`, `bunx turbo build
  --filter=dashboard` — all green

## [2026-08-07] Dashboard — removed dashboard page, sidebar rework

Scope: `apps/dashboard`.

### Dead Code Removed
- `apps/dashboard/src/pages/dashboard/dashboard-page.tsx` — deleted (with the
  `pages/dashboard/` directory). The workspace-card landing page is gone; the index
  route now redirects to the active workspace's board (`/workspaces/:slug`, or
  `/workspaces/new` when the user has no workspaces).

### Navigation Reworked
- `apps/dashboard/src/components/app-sidebar.tsx` — removed the "Dashboard" nav item
  and the workspace "Settings" nav item. The "Workspace" group is now Profile, Board,
  Members.
- `apps/dashboard/src/components/team-switcher.tsx` — added a "Workspace settings"
  dropdown entry (admin/owner only) that links to `/workspaces/:slug/settings`.

### Files Added
- `apps/dashboard/src/pages/workspaces/workspace-redirect.tsx` — index-route redirect
  (`WorkspaceRedirect`) replacing the dashboard page.

### Verification
- `bunx tsc --noEmit`, `bunx eslint . --max-warnings 0`, `bunx turbo build
  --filter=dashboard` — all green (Node 24.14.1)

## [2026-08-06] Dashboard — authentication system (spec `04-authetication-system.md`)

Scope: `apps/dashboard`.

### Placeholder Data Removed
- `apps/dashboard/src/components/app-sidebar.tsx` — removed the hardcoded `data.user`
  (Alex Morgan) placeholder; the sidebar now renders the authenticated user from
  `useAuth()` (`NavUser` receives real `name`/`email`).
- `apps/dashboard/src/lib/api.ts` — dropped the previous empty-string API base in favor
  of `/api` (see Vite proxy change below).

### Config Replaced
- `apps/dashboard/vite.config.ts` — the `"/auth"` + `"/workspace"` dev proxy entries
  (which collided with the new `/auth/login` and `/auth/register` SPA routes) were
  replaced by a single `"/api"` entry with a `rewrite` that strips the `/api` prefix
  before forwarding to the API on port 4000.

### Impact
- Files added: 13 (auth feature slice, guards, auth layout/pages, redirect helper,
  updated router/providers/sidebar/nav-user)
- Dependencies added (`apps/dashboard`): `framer-motion@11.18.2`, `sonner@^2.0.7`

### Verification
- `turbo lint`, `turbo check-types`, `turbo build` — all green (Node 20.20.2)

## [2026-08-06] Dashboard — moved shadcn sample sidebar composition out of `packages/ui`

Scope: `packages/ui`, `apps/dashboard`.

### Dead Code Moved (shadcn dashboard-05 sample)
- `packages/ui/src/components/app-sidebar.tsx` — deleted; rewritten app-specific at
  `apps/dashboard/src/components/app-sidebar.tsx`
- `packages/ui/src/components/nav-main.tsx` — deleted; dashboard-local (supports plain
  router links + collapsible submenus)
- `packages/ui/src/components/nav-projects.tsx` — deleted; dashboard-local ("Boards" group)
- `packages/ui/src/components/nav-user.tsx` — deleted; dashboard-local (avatar fallback)
- `packages/ui/src/components/team-switcher.tsx` — deleted; dashboard-local ("Workspaces")
- Reason: these were generic shadcn sample files with demo data (`shadcn`/`m@example.com`,
  Acme teams, `#` links). App composition belongs in the app, not the shared ui package.
  Only the dashboard imported them (grep-verified). Generic primitives
  (`components/ui/*`) stay in `packages/ui`.

### Impact
- Files deleted: 5 (ui package samples)
- Files added: 5 (dashboard-local customized components) + updated `dashboard-layout.tsx`

### Verification
- `bun run check-types`, `bun run lint`, `bun run build` in `apps/dashboard` — all pass

## [2026-08-03] Refactor Session — dead code & unused dependencies (repo-wide)

Scope: `apps/web`, `apps/api`, `packages/types`, `packages/ui`, `apps/docs`.
Tools used: knip (v6.31.0, temp install under Node 20 due to system Node 18 incompatibility),
ts-prune, depcheck, manual grep verification, full lint/type-check/build pipeline.

### Unused Dependencies Removed
- `@hookform/resolvers@^5.7.1` (packages/ui) — flagged by knip AND depcheck; grep
  confirmed zero imports in `packages/ui/src` and `packages/ui/app`. `form.tsx` uses
  `react-hook-form` directly but no resolvers. Re-install when a consuming app wires
  Zod validation into `@nimbus/ui` forms (it belongs in the app, not the package).
- `zod@^4.4.3` (packages/ui) — flagged by knip AND depcheck; grep confirmed zero imports
  in `packages/ui`. Same reasoning as above — validation schemas live in `@nimbus/types`,
  not the ui package.

### Dead Code Removed
- `apps/docs/app/page.tsx` — removed broken `@nimbus/ui/button` import and `<Button
  appName="docs">` usage. This was create-turbo boilerplate referencing an export path
  that never resolved (`"./*"` maps to `src/*.tsx`; component lives at
  `src/components/ui/button.tsx`) and used an `appName` prop that does not exist on the
  real component. The line had never compiled — it was the root cause of the
  pre-existing `docs#build` / `docs#check-types` failures. Removing it makes the entire
  repo verification pipeline green (lint 5/5, check-types 5/5, build 4/4).

### Impact
- Files deleted: 0
- Dependencies removed: 2
- Lines of code removed: ~10 (6 deps lines + 4 boilerplate lines)
- Pipeline status: `turbo lint`, `turbo check-types`, `turbo build` — ALL GREEN
  (first time since the docs export-path breakage was introduced)

### Remaining (manual review needed)
- `apps/web/components/landing/*` (15 files) — still unreferenced; landing2 redesign
  (only `navbar.tsx` exists) is in progress. Keep as reference until redesign lands.
- `apps/api/scripts/apply-sql.ts` — knip flags as unused; it is the manual SQL migration
  runner for the AGENTS.md workflow (`manual_search_vector.sql` exists in migrations/).
  Operational script, run manually — not dead code.
- Root devDependencies `@opencode-ai/plugin`, `ecc-universal` — knip flags; consumed by
  `.opencode/` tooling (`opencode.json` plugin path, `.opencode/package.json`). Keep.
- `packages/typescript-config/nextjs.json` — knip "unresolved import: next" is the TS
  language-service plugin reference, not a module import. False positive. Keep.
- `@nimbus/ui@*` in `apps/docs` — knip now flags it because the only import was removed;
  kept because docs is the ui package's showcase app and will import components again.
- `packages/ui` `./styles.css` export — never imported; part of shadcn design-system
  public surface. Keep.

### Verification
- `turbo lint` — 5/5 passed
- `turbo check-types` — 5/5 passed (docs fixed; was failing pre-session)
- `turbo build` — 4/4 passed (docs fixed; was failing pre-session)
- `bun install` — lockfile clean, no dangling references
- knip re-run — no new findings; remaining items are documented keeps (above)

## [2026-08-03] Refactor Session — dead code & unused dependencies (repo-wide)

Scope: `apps/web`, `apps/api`, `packages/types`, `packages/ui`.
Tools used: knip (with temporary workspace config), ts-prune, manual grep verification,
empirical build test for CSS-dependent packages.

### Unused Dependencies Removed
- `lucide-react@^1.28.0` (packages/ui) — knip-flagged; grep confirmed zero imports in
  code. Only reference was `components.json` metadata (`"iconLibrary": "lucide"`), which
  is shadcn CLI config, not runtime code. Re-install when an icon-using component is added.
- `@tailwindcss/postcss@^4.3.3` (packages/ui) — knip-flagged; the package has no
  postcss config and no build step (`globals.css` is compiled by the consuming app).
- `tailwindcss@^4.3.3` (apps/web) — knip-flagged. Empirically verified: `web:build`
  passes without the direct dep because `@tailwindcss/postcss` depends on it and the
  `@import "tailwindcss"` in `globals.css` resolves through it. Compiled CSS confirmed to
  contain Tailwind output (`.bg-bg`, `--color-bg`, `.min-h-screen`).

### Unused Exports Removed
- `apps/api/src/db/schema.ts` — `InsertUser`, `SelectUser` (ts-prune + grep: zero refs)
- `packages/types/src/constants.ts` — `WORKSPACE_ROLES` const (zero refs repo-wide).
  The derived `WorkspaceRole` type is still used (`helpers/rbac.ts`, middleware), so it
  was kept as an explicit union: `"owner" | "admin" | "member"`. Type-identical.

### Dead Code Removed
- `apps/web/app/page.tsx` — 8 unused imports (`Nav`, `Hero`, `LogoStrip`, `Features`,
  `HowItWorks`, `Testimonials`, `CTABand`, `Footer`) plus the fully commented-out old
  landing JSX block. These were the cause of `web:lint` failing (`--max-warnings 0`,
  8 `no-unused-vars` warnings). Page now renders `<Navbar />` only. Restores green lint.

### Impact
- Files deleted: 0
- Dependencies removed: 3
- Lines of code removed: ~34 (plus 8 import lines)
- Lint status: `web:lint` restored to passing (was failing at baseline)

### Remaining (manual review needed)
- `apps/web/components/landing/*` (15 files) — now fully unreferenced after the
  `page.tsx` cleanup. Kept intentionally: branch is an active landing-page redesign
  (`landing2/` in progress); old page is likely a reference/WIP. Delete once the new
  landing is complete and the old one is confirmed abandoned.
- `packages/ui` `./styles.css` export — never imported by any app (docs imports only
  `@nimbus/ui/button`). Part of the shadcn design-system public surface; kept.
- Pre-existing issue (not caused by this session): `apps/docs` `check-types` fails —
  `@nimbus/ui/button` cannot resolve because `packages/ui`'s `"./*"` export maps to
  `src/*.tsx` while the component lives at `src/components/ui/button.tsx`.
- `tailwindcss`/`@tailwindcss/postcss` in `packages/ui` — `tailwindcss` kept (knip counts
  `@import "tailwindcss"` in `globals.css` as usage).

### Verification
- `turbo lint` — 5/5 passed (web now green)
- `turbo check-types` — web, api, @nimbus/types, @nimbus/ui passed; docs fails
  pre-existing (see above)
- `turbo build --filter=web --filter=api` — passed; compiled CSS verified to include
  Tailwind utilities after the `tailwindcss` removal
- `bun install` — lockfile clean, no dangling references

## [2026-08-01] Refactor Session — apps/web cleanup

Scope: `apps/web` only. Tools used: knip, ts-prune, manual grep verification.

### Unused Dependencies Removed
- `@nimbus/ui@*` — Never imported by `apps/web` (knip-flagged; grep confirmed zero
  references). Still used by `apps/docs`, which declares its own dependency.

### Unused Files Deleted
- `apps/web/public/next.svg` — create-turbo boilerplate, no references
- `apps/web/public/vercel.svg` — create-turbo boilerplate, no references
- `apps/web/public/turborepo-dark.svg` — create-turbo boilerplate, no references
- `apps/web/public/turborepo-light.svg` — create-turbo boilerplate, no references
- `apps/web/public/file-text.svg` — create-turbo boilerplate, no references
- `apps/web/public/globe.svg` — create-turbo boilerplate, no references
- `apps/web/public/window.svg` — create-turbo boilerplate, no references
- `apps/web/app/fonts/GeistVF.woff` — unused after layout switched to
  `next/font/google`; `apps/docs` keeps its own copy
- `apps/web/app/fonts/GeistMonoVF.woff` — same as above

### Duplicate Code Consolidated
- `LogoMark` extracted to `components/landing/logo-mark.tsx`
- Reason: the Nimbus logo SVG (mark + circle) was copy-pasted in
  `logo.tsx` and `footer.tsx`; both now render `LogoMark` (footer passes `size={24}`)

### Unused Exports Removed
- `components/landing/data.ts` — `KanbanColumn`, `Testimonial`, `HowStep`
  were exported but only referenced within the module (ts-prune). Now module-private.
- `KanbanIssue` kept exported — imported by `issue-card.tsx`.

### Impact
- Files deleted: 9
- Dependencies removed: 1
- Lines of code removed: ~120 (9 files + 12 duplicated SVG lines)

### Remaining (manual review needed)
- Root `package.json` devDependencies `@opencode-ai/plugin`, `ecc-universal`
  flagged unused by knip — false positives; consumed by `.opencode/` plugin config,
  not code imports. Kept.
- Next.js framework exports (`default`, `metadata` in `app/*`) flagged by ts-prune —
  false positives; consumed by framework convention. Kept.
- `#`-placeholder links in landing page (`nav.tsx`, `hero.tsx`, `footer.tsx`) —
  intentional mock links for a marketing page, not dead code. Kept.

### Verification
- `turbo lint --filter=web` — passed (0 warnings, ESLint `--max-warnings 0`)
- `turbo check-types --filter=web` — passed (Node 20.20.2; system Node 18 fails
  Next.js 16's requirement independently of these changes)
- `turbo build --filter=web` — passed
- knip re-run — no unused files/exports/dependencies remaining in `apps/web`
