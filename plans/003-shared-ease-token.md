# 003 — Extract the shared EASE curve token

- **Status**: DONE
- **Commit**: `734eb69`
- **Severity**: LOW
- **Category**: 7 Cohesion & tokens
- **Estimated scope**: 1 new file + 5 edited files

## Problem

The same entrance ease curve `[0.16, 1, 0.3, 1]` is hand-typed in at least six places. Identical curves duplicated across files is a consolidation finding (AUDIT §7): if it ever changes, five files must change in lockstep or the motion drifts.

Current occurrences:

- `apps/web/components/landing/reveal.tsx:27` — `transition={{ duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] }}`
- `apps/web/components/landing/hero.tsx:14` — `const EASE = [0.16, 1, 0.3, 1] as const;`
- `apps/web/components/landing/faq-item.tsx:13` — `const EASE = [0.16, 1, 0.3, 1] as const;`
- `apps/web/components/landing/product-window.tsx:29` — `ease: [0.16, 1, 0.3, 1]` (inline)
- `apps/web/components/landing/how-it-works.tsx:56` and `:64` — `transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}`

## Target

One shared token in a new module `apps/web/components/landing/motion.ts`:

```ts
export const EASE = [0.16, 1, 0.3, 1] as const;
```

All five files import it and use `ease: EASE`. No other change to values, durations, or behavior.

## Repo conventions to follow

- The `as const` pattern already typechecks today (`hero.tsx:14`, `faq-item.tsx:13` pass `check-types`), so a module-level `export const EASE = [0.16, 1, 0.3, 1] as const;` will typecheck identically.
- Module placement matches existing shared landing helpers (`container.ts`, `data.ts` live in `components/landing/`).

## Steps

1. Create `apps/web/components/landing/motion.ts` with the export above.
2. `reveal.tsx` — add `import { EASE } from "./motion";`, replace `ease: [0.16, 1, 0.3, 1]` with `ease: EASE`.
3. `hero.tsx` — replace the local `const EASE = [0.16, 1, 0.3, 1] as const;` with `import { EASE } from "./motion";`. Keep the existing `EASE` references as-is (they now resolve to the import).
4. `faq-item.tsx` — replace the local `const EASE = [0.16, 1, 0.3, 1] as const;` with `import { EASE } from "./motion";`.
5. `product-window.tsx` — add the import; replace inline `ease: [0.16, 1, 0.3, 1]` with `ease: EASE`.
6. `how-it-works.tsx` — add the import; replace both inline `ease: [0.16, 1, 0.3, 1]` occurrences (lines 56, 64) with `ease: EASE`.

Do NOT touch `ease: "easeInOut"` pulse-dot transitions (e.g. `kanban-board.tsx`, `stats.tsx`, `features-content.tsx`, `how-it-works-content.tsx`) — those are a different, intentional curve.

## Boundaries

- Do NOT change any duration, delay, or value — rename/consolidate only.
- Do NOT touch `packages/ui`.
- If any file drifted since `734eb69`, STOP and report instead of improvising.

## Verification

- **Mechanical**:
  - `turbo lint --filter=web`
  - `turbo check-types --filter=web`
  - `turbo build --filter=web`
- **Feel check**: load `/` and `/features`; scroll reveals and the hero entrance should look byte-identical to before (same curve, same durations).
- **Done when**: `rg "0.16, 1, 0.3, 1" apps/web` returns zero results (except `motion.ts`).
