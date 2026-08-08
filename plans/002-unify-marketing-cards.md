# 002 — Unify the marketing card grids with accent identity

- **Status**: DONE
- **Commit**: `734eb69`
- **Severity**: MEDIUM
- **Category**: 7 Cohesion
- **Estimated scope**: 1 new file + 7 edited files

## Problem

The marketing site now has two tiers of polish. The recent pass gave `features-content.tsx`, `how-it-works-content.tsx`, `stats.tsx`, the FAQ, and the footer accent dots, pulsing dots, and accent-tinted hover borders. The remaining card grids still use plain shadow-only hovers with **no accent identity**, so whole pages read as visually behind the rest of the site:

- `apps/web/components/landing/feature-grid.tsx:63,90,105,123`
- `apps/web/components/pages/comparison-content.tsx:96,109,140,162`
- `apps/web/app/about/page.tsx:80`
- `apps/web/app/contact/page.tsx:59`
- `apps/web/app/glossary/page.tsx:72`
- `apps/web/app/security/page.tsx:123`
- `apps/web/app/compare/page.tsx:61`

Representative current card (`apps/web/app/about/page.tsx:80`):

```tsx
<div className="flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-6 transition-shadow duration-300 hover:shadow-soft">
```

Same pattern everywhere: `transition-shadow duration-300 hover:shadow-soft` — no accent dot, no tinted hover border.

## Target

Every card grid above gets the cohesion treatment used by the just-polished sections. Two ingredients:

1. A pulsing accent dot at the top of the card — mirroring `how-it-works-content.tsx` perks (dot above the heading).
2. A tinted hover border + shadow — mirroring `features-content.tsx:113-125` (`transition-[border-color,box-shadow] duration-300 hover:shadow-soft` + `hover:border-<accent>/50`).

New shared client component `apps/web/components/landing/accent-dot.tsx`:

```tsx
"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@nimbus/ui/lib/utils";

export function AccentDot({
  className,
  delay = 0,
}: {
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.span
      aria-hidden
      className={cn("block size-2 rounded-full", className)}
      animate={reduce ? undefined : { opacity: [0.35, 1, 0.35] }}
      transition={
        reduce
          ? undefined
          : {
              duration: 2.4,
              repeat: Infinity,
              ease: "easeInOut",
              delay,
            }
      }
    />
  );
}
```

Shared accent palette (colors already exist as theme tokens in `apps/web/app/globals.css` — do not add new ones). Cycle by card index:

```ts
const ACCENTS = [
  { dot: "bg-accent-sky", hover: "hover:border-accent-sky/50" },
  { dot: "bg-accent-purple", hover: "hover:border-accent-purple/50" },
  { dot: "bg-accent-pink", hover: "hover:border-accent-pink/50" },
  { dot: "bg-accent-orange", hover: "hover:border-accent-orange/50" },
  { dot: "bg-accent-teal", hover: "hover:border-accent-teal/50" },
  { dot: "bg-accent-green", hover: "hover:border-accent-green/50" },
];
```

Card classes become (replace the exact current `transition-shadow duration-300 hover:shadow-soft` fragment):

```tsx
"flex h-full flex-col gap-3 rounded-lg border border-hairline bg-card p-6 transition-[border-color,box-shadow] duration-300 hover:shadow-soft"
```

combined with the per-card `hover` class, and an `<AccentDot className={accents.dot} delay={index * 0.3} />` added as the first child inside the card.

## Repo conventions to follow

- Pulsing dot pattern: `apps/web/components/pages/how-it-works-content.tsx` perks section (lines ~138-152) — dot above the heading, `2.4s` easeInOut opacity `[0.35, 1, 0.35]`.
- Tinted hover border + scoped transition: `apps/web/components/pages/features-content.tsx:113-125`.
- Reduced motion: every pulsing element branches on `useReducedMotion()` (see `features-content.tsx:130-140`). The shared `AccentDot` handles this — cards themselves stay static.
- Server pages (`about`, `contact`, `glossary`, `security`, `compare`) are NOT `"use client"` — importing a client component (`AccentDot`) from them is fine and does NOT make the page a client component. Do not add `"use client"` to those pages.

## Steps

1. Create `apps/web/components/landing/accent-dot.tsx` (verbatim above).
2. **`apps/web/components/landing/feature-grid.tsx`** (already `"use client"`) — richest treatment, the landing mirror of `/features`:
   - Add per-card accent data in a small array (or a module-level `ACCENTS`-style const indexed by position): Live board card → green, Workspaces & roles → purple, Issue tracking & search → orange, Auth & access → teal.
   - Add a 1px accent top-strip to each card, mirroring `features-content.tsx:119-125`:
     ```tsx
     <span
       aria-hidden
       className={cn(
         "pointer-events-none absolute inset-x-0 top-0 h-1",
         dot
       )}
     />
     ```
     (the strip uses the card's `dot` color; the card needs `relative` and `overflow-hidden` added to its `className`, and `cn` is already imported).
   - Change each card's `transition-shadow duration-300 hover:shadow-soft` → `transition-[border-color,box-shadow] duration-300 hover:shadow-soft` + the card's `hover` border class.
   - Add an `<AccentDot className={dot} delay={index * 0.3} />` beside the existing "Live board" label dot row for the big card, and at the top of the other three cards.
3. **`apps/web/components/pages/comparison-content.tsx`** (server component) — cards at lines 96, 109, 140, 162: add the scoped transition + tinted hover border + `<AccentDot>` first-child, cycling `ACCENTS` by index. Import `AccentDot` and `cn` from `@nimbus/ui/lib/utils`.
4. **`apps/web/app/about/page.tsx:80`**, **`contact/page.tsx:59`**, **`glossary/page.tsx:72`**, **`security/page.tsx:123`**, **`compare/page.tsx:61`** — same change: add imports (`AccentDot`, `cn`), apply the scoped transition + `ACCENTS[index % ACCENTS.length]` hover class, and put `<AccentDot>` first inside each card, cycling by index.
   - For glossary/compare cards, the card element is an `<a>`; apply the classes to the `<a>` and put the dot inside it.
   - These pages currently do not import `cn`; add `import { cn } from "@nimbus/ui/lib/utils";`.

## Boundaries

- Do NOT restyle markup/structure beyond adding the dot and changing the card `className`. Keep existing typography and layout.
- Do NOT add new Tailwind color tokens — use only the `bg-accent-*` / `hover:border-accent-*/50` classes already used in the repo.
- Do NOT add `"use client"` to the server page files.
- Do NOT touch `features-content.tsx` or `how-it-works-content.tsx` — they are the exemplars.
- If a file's markup no longer matches the cited line (drift), STOP and report instead of improvising.

## Verification

- **Mechanical**:
  - `turbo lint --filter=web`
  - `turbo check-types --filter=web`
  - `turbo build --filter=web`
- **Feel check** (run the marketing site):
  - `/features` vs `/` feature grid and `/about`, `/contact`, `/glossary`, `/security`, `/compare`, and a `/compare/nimbus-vs-jira` page: every card now shows a pulsing accent dot and an accent-tinted border on hover, matching the `/features` cards.
  - Pulsing dots are staggered (`delay={index * 0.3}`), subtle, not strobing.
  - Toggle `prefers-reduced-motion` (DevTools Rendering panel): dots stop pulsing (static full-opacity dot remains — it is an `aria-hidden` decoration), borders still tint on hover.
  - On a 375px viewport the dots do not overlap headings or cause reflow.
- **Done when**: every listed card grid has the accent dot + tinted hover; reduced-motion stops the pulse; build passes.
