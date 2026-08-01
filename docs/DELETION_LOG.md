# Code Deletion Log

## [2026-08-01] Refactor Clean Session

### Detection Tools Used
- knip v5.70.0 (Node 18 environment — v6+ requires Node 20, used v5 for compatibility)
- ts-prune (project-scoped output only; cross-package usage verified manually with grep)
- depcheck (apps/api — no issues found)
- Manual grep audit of all exports across apps/api, packages/types, packages/ui
- ESLint baseline: clean, 0 warnings (turbo lint passes with `--max-warnings 0`)

### Unused Files Deleted
- `packages/ui/src/card.tsx` - Removed by: never imported anywhere in monorepo
  (create-turbo boilerplate; contained a template bug: dangling quote in href)
- `packages/ui/src/code.tsx` - Removed by: never imported anywhere in monorepo
  (create-turbo boilerplate)

### Unused Dependencies Removed
- `packages/ui/package.json`: `react-dom@^19.2.0` - Last used: never (no `react-dom`
  import in any component; knip-flagged)
- `packages/ui/package.json`: `@types/react-dom@19.2.2` (dev) - Last used: never
  (knip-flagged)

### Unused Exports Removed (made module-private)
- `apps/api/src/utils/cookies.ts` - `accessCookieOptions`, `refreshCookieOptions`
  (only referenced inside the same file; knip-flagged as unused exports)
- `apps/api/src/utils/workspace.ts` - `slugify` (only referenced by
  `resolveUniqueSlug` in the same file; knip-flagged as unused export)

### Impact
- Files deleted: 2
- Dependencies removed: 2
- Exports made private: 3
- Lines of code removed: ~42
- Knip findings after cleanup: 3 remaining, all expected false positives /
  intentional (see below)

### Remaining knip findings (manual review needed — KEEP)
- `package.json`: `@opencode-ai/plugin` devDep — not statically imported anywhere;
  retained because opencode's plugin runtime may resolve it at runtime and it is
  tooling infrastructure. Verify before removing.
- `package.json`: `ecc-universal` devDep — knip cannot see it, but it IS loaded via
  `opencode.json` `"plugin": ["ecc-universal/.opencode/dist/index.js"]`. Do not remove.
- `packages/typescript-config/nextjs.json`: unlisted `next` — false positive; the
  config `extends` Next's own tsconfig and `next` is a dependency of the consuming
  apps. Do not remove.

### Intentional non-removals (duplicates reviewed)
- `getWorkspaceIssue` / `getWorkspaceLabel` / `getWorkspaceMembership`
  (helpers/issue.helper.ts, label.helper.ts, workspace.helper.ts) — same
  "scoped row by id + workspaceId" shape. Kept as-is: a generic consolidation
  would sacrifice Drizzle type inference and readability for ~15 lines of
  duplicated query code. Revisit if a third similar helper appears.
- `WORKSPACE_ROLES`, `IssueStatus`, `IssuePriority` in `@nimbus/types/constants.ts`
  — not consumed by the API, but they are the shared contract package's public
  API for the upcoming web app. `WORKSPACE_ROLES` is also the single source of
  truth for the `WorkspaceRole` type used by the API. Kept by design.

### Testing / Verification
- `turbo lint` — PASS (5/5 packages, `--max-warnings 0`)
- `turbo check-types --filter=api` — PASS (tsc --noEmit)
- `turbo build --filter=api` — PASS (tsc)
- knip re-run — confirms all targeted findings resolved
- NOT runnable in this environment: `web` and `docs` check-types/build fail
  **pre-existing** due to Node 18.19.1 vs Next.js 16.2 requiring Node >= 20.9;
  unrelated to this cleanup (verified against baseline before changes).
- No test framework in this repo (verification = lint + type-check + build,
  per AGENTS.md).

### Commits
None created — working tree contained unrelated in-progress work (labels feature)
at cleanup time. Changes are staged in the working tree for review:
`packages/ui/package.json`, `packages/ui/src/card.tsx` (deleted),
`packages/ui/src/code.tsx` (deleted), `apps/api/src/utils/cookies.ts`,
`apps/api/src/utils/workspace.ts`.
