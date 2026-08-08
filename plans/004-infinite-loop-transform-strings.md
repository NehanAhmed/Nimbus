# 004 — Use transform strings for infinite motion loops

- **Status**: DONE
- **Commit**: `734eb69`
- **Severity**: LOW
- **Category**: 5 Performance
- **Estimated scope**: 3 files

## Problem

Framer Motion `x`/`y` shorthand props on continuously-looping animations run their transform math on the main thread rather than going through the compositor-optimized transform path (AUDIT §5). Today's impact is small (one marketing page), but three infinite loops use shorthands and are the most likely to jank under load:

- `apps/web/components/landing/kanban-board.tsx:78-88` — the "moving card" loop:
  ```tsx
  animate={reduce ? undefined : { x: [0, 88, 0], y: [0, -6, 0] }}
  transition={reduce ? undefined : { duration: 5, repeat: Infinity, ease: "easeInOut" }}
  ```
- `apps/web/components/landing/float.tsx:20-23` — the float bob, used by hero chips, stats cards, closing CTA, page heroes:
  ```tsx
  animate={reduce ? undefined : { y: [0, -distance, 0] }}
  transition={{ repeat: Infinity, duration, delay, ease: "easeInOut" }}
  ```
- `apps/web/components/landing/footer.tsx:254` — the watermark wordmark:
  ```tsx
  animate={reduce ? undefined : { y: [0, -10, 0] }}
  transition={reduce ? undefined : { duration: 9, repeat: Infinity, ease: "easeInOut" }}
  ```

## Target

Animate the full `transform` string instead of the `x`/`y` shorthands. Values and timings are unchanged.

`kanban-board.tsx` moving card:

```tsx
animate={
  reduce
    ? undefined
    : {
        transform: [
          "translate(0px, 0px)",
          "translate(88px, -6px)",
          "translate(0px, 0px)",
        ],
      }
}
```

`float.tsx`:

```tsx
animate={
  reduce
    ? undefined
    : {
        transform: [
          "translateY(0px)",
          `translateY(${-distance}px)`,
          "translateY(0px)",
        ],
      }
}
```

`footer.tsx` wordmark:

```tsx
animate={
  reduce
    ? undefined
    : {
        transform: [
          "translateY(0px)",
          "translateY(-10px)",
          "translateY(0px)",
        ],
      }
}
```

Keep the existing `transition` props and the `reduce` guards exactly as they are.

## Repo conventions to follow

- Reduced-motion branching is already in place in all three files — do not remove or alter it.
- The `Float` component's `whileHover` rotate wiggle (`float.tsx:24-36`) is transient (only during hover) and already uses the rotate shorthand; leave it as-is — it is not an infinite loop.

## Steps

1. `apps/web/components/landing/kanban-board.tsx` — replace the `animate` object on the moving card (lines 79-83) with the `transform` array above.
2. `apps/web/components/landing/float.tsx` — replace `animate={reduce ? undefined : { y: [0, -distance, 0] }}` with the `transform` array above.
3. `apps/web/components/landing/footer.tsx` — replace the wordmark `animate` (line 254) with the `transform` array above.

Deliberate exception — do NOT touch: the traveling dot in `apps/web/components/landing/how-it-works.tsx:64-88` animates `top`/`left` percentages along the connector line. Translating that to a transform would require runtime measurement of the line height (translateY percentages are relative to the element's own size, not the parent). It is a single tiny decorative element; converting it is out of scope for this plan.

## Boundaries

- Do NOT change any duration, repeat, delay, or `reduce` logic.
- Do NOT touch the `whileHover` wiggle in `float.tsx`.
- If a file drifted since `734eb69`, STOP and report instead of improvising.

## Verification

- **Mechanical**:
  - `turbo lint --filter=web`
  - `turbo check-types --filter=web`
  - `turbo build --filter=web`
- **Feel check** (run `/`):
  - The kanban "moving card", the floating hero chips/stats/CTA stickers, and the footer watermark bob exactly as before — identical speed and distance.
  - DevTools Performance panel, CPU 6x slowdown, recording 10s: the main-thread frames for these loops should be visibly cheaper (fewer layout/paint markers) than before.
  - Toggle `prefers-reduced-motion`: all three loops freeze (transform stops being applied), matching the previous behavior.
- **Done when**: loops look identical, reduced-motion still freezes them, and `rg "animate=\\{[^}]*\\by\\b" apps/web/components/landing` shows no infinite `y`/`x` shorthand loops remaining (the transient `whileHover` rotate and the how-it-works traveling dot are the allowed exceptions).
