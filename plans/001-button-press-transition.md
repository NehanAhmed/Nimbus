# 001 — Scope the Button press transition and soften the press

- **Status**: DONE
- **Commit**: `734eb69`
- **Severity**: MEDIUM
- **Category**: 5 Performance / 3 Physicality
- **Estimated scope**: 1 file, 1 line

## Problem

The shared Button is the single most-used component in the app (every CTA, nav button, and dialog action across the marketing site *and* the dashboard). Its base class uses `transition-all` and an over-strong press transform.

`packages/ui/src/components/ui/button.tsx:8` — current:

```tsx
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 text-sm font-medium whitespace-nowrap transition-all active:scale-90 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
```

Two problems, per AUDIT §5 and §3:

1. `transition-all` animates every changing property off-GPU (it also picks up `box-shadow`, `filter`, any future property) — always a finding.
2. `active:scale-90` shrinks the button to 90%, far stronger than the subtle press band (0.95–0.98). Press feedback should be 100–160ms, `ease-out`, nearly invisible.

## Target

```tsx
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 text-sm font-medium whitespace-nowrap transition-[transform,background-color,box-shadow] duration-150 ease-out active:scale-[0.97] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
```

Only two tokens change: `transition-all` → `transition-[transform,background-color,box-shadow] duration-150 ease-out`, and `active:scale-90` → `active:scale-[0.97]`.

## Repo conventions to follow

- The marketing site already uses scoped transitions for exactly this reason: e.g. `apps/web/components/pages/features-content.tsx:115` uses `transition-[border-color,box-shadow] duration-300`, and text links use `transition-colors duration-150` (`apps/web/components/landing/nav-bar.tsx:53`).
- `duration-150` matches the site's existing color-transition cadence, so hover background feel is unchanged.
- `ease-out` is the AUDIT default for press (starts fast, feels responsive).

## Steps

1. Edit `packages/ui/src/components/ui/button.tsx:8` — replace the two tokens described above. Do not touch anything else in the string, the variants, sizes, or `asChild`/`Slot` logic.

## Boundaries

- Do NOT touch any other file. This is a shared component consumed by `apps/web` and `apps/api`-adjacent UI; the dashboard app also uses it — that is the intended scope, both apps benefit.
- Do NOT gate the press with `prefers-reduced-motion` — a 0.97 press is minimal feedback, which reduced motion permits (AUDIT §6: fewer and gentler, not zero).
- If the file drifted since commit `734eb69` and the base string no longer matches, STOP and report instead of improvising.

## Verification

- **Mechanical**:
  - `turbo lint --filter=ui`
  - `turbo check-types --filter=ui`
  - `turbo build --filter=ui`
  - Then `turbo build --filter=web` (web consumes the package) — all must pass.
- **Feel check**: run the marketing site, press a primary CTA ("Get started free") and a pill-secondary button. Confirm:
  - The press is a subtle 0.97 squish, not a dramatic shrink.
  - Hover background-color still fades in smoothly (150ms).
  - In DevTools (Performance panel, CPU 6x slowdown), pressing the button triggers no layout work — only composite.
- **Done when**: press feels subtle; DevTools shows no layout/paint on press.
