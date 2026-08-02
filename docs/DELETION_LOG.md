# Code Deletion Log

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
