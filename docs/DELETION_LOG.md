# Code Deletion Log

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
