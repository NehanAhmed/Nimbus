# 005 — Animate the comparison-page FAQ with the landing accordion

- **Status**: DONE
- **Commit**: `734eb69`
- **Severity**: LOW
- **Category**: 8 Missed opportunity (cohesion)
- **Estimated scope**: 1 file (plus reuse of existing components)

## Problem

The comparison pages (`/compare/nimbus-vs-jira` etc.) render their FAQ as plain stacked Q/A blocks, while the landing page's FAQ was just upgraded to animated accordions with accent chips and a smooth height/opacity transition. Same kind of content, two different interaction models — a cohesion gap.

`apps/web/components/pages/comparison-content.tsx:180-187` — current:

```tsx
<div className="mt-10 flex flex-col gap-8">
  {faq.map((item) => (
    <div key={item.q}>
      <h3 className="font-sans text-[17px] font-semibold text-ink">{item.q}</h3>
      <p className="mt-2 text-[15px] leading-[1.6] text-ink-muted">{item.a}</p>
    </div>
  ))}
</div>
```

`faq` is typed `{ q: string; a: string }[]` (`apps/web/components/pages/comparison-data.ts:27`).

## Target

Render the comparison FAQ with the existing landing `FaqItem` component, which already implements the animated, reduced-motion-aware accordion (Collapsible + framer-motion height animation + accent chip + rotating chevron). The `FaqItem` requires `accent` and `chipBg` fields on each item, so map them in.

```tsx
import { FaqItem } from "../landing/faq-item";

const FAQ_ACCENTS = [
  { accent: "bg-accent-sky", chipBg: "bg-accent-sky/25" },
  { accent: "bg-accent-purple", chipBg: "bg-accent-purple/25" },
  { accent: "bg-accent-pink", chipBg: "bg-accent-pink/25" },
  { accent: "bg-accent-orange", chipBg: "bg-accent-orange/25" },
  { accent: "bg-accent-teal", chipBg: "bg-accent-teal/25" },
  { accent: "bg-accent-green", chipBg: "bg-accent-green/25" },
];
```

Replace the inner `{faq.map(...)}` block with:

```tsx
<div className="mt-10 flex flex-col gap-4">
  {faq.map((item, index) => (
    <FaqItem
      key={item.q}
      index={index}
      item={{
        ...item,
        ...FAQ_ACCENTS[index % FAQ_ACCENTS.length],
      }}
      defaultOpen={index === 0}
    />
  ))}
</div>
```

## Repo conventions to follow

- The landing FAQ does exactly this: `apps/web/components/landing/faq-section.tsx:22-47` maps `FAQ_ITEMS` (which carry `accent` + `chipBg`, see `faq-data.ts`) into `FaqItem` with `defaultOpen={index === 0}`.
- `FaqItem` (`apps/web/components/landing/faq-item.tsx`) is a `"use client"` component with its own `useReducedMotion()` branch — the comparison page (`comparison-content.tsx`) is a server component, which is fine: importing and rendering a client component with serializable props from a server component is allowed. Do NOT add `"use client"` to `comparison-content.tsx`.
- Accent classes are existing tokens; the palette above cycles the six sticker colors exactly like `faq-data.ts`.

## Steps

1. In `apps/web/components/pages/comparison-content.tsx`: add `import { FaqItem } from "../landing/faq-item";`.
2. Add the `FAQ_ACCENTS` const at module scope (top of file, near `EYEBROW`).
3. Replace the `{faq.map((item) => ( <div key={item.q}> ... ))}` block inside the "Frequently asked questions" section (lines 180-187) with the `FaqItem` map above.

Note: plan `002-unify-marketing-cards.md` also edits `comparison-content.tsx` (the pricing/choose card classes, different lines). Apply plan 002 first, then this plan, to avoid conflicting edits.

## Boundaries

- Do NOT touch `comparison-data.ts` (keep `faq` as `{ q; a }[]` — the mapping supplies accent data at render time).
- Do NOT change the FAQ heading, section wrapper, or the `Reveal` that contains it.
- Do NOT add `"use client"` to `comparison-content.tsx`.
- Do NOT modify `faq-item.tsx` or `faq-data.ts` — reuse them as-is.
- If the file drifted since `734eb69`, STOP and report instead of improvising.

## Verification

- **Mechanical**:
  - `turbo lint --filter=web`
  - `turbo check-types --filter=web`
  - `turbo build --filter=web`
- **Feel check** (run `/compare/nimbus-vs-jira`):
  - The FAQ now shows accordion items with numbered accent chips; the first is open by default; clicking a question animates the answer open/closed with a smooth height fade and the chevron rotates 180°.
  - Toggle `prefers-reduced-motion`: items still expand/collapse instantly (no height animation) — matching the landing FAQ.
  - The FAQ section matches the landing page's FAQ styling (border cards, accent chips, same spacing rhythm).
- **Done when**: comparison FAQ renders as animated accordions identical in feel to the landing FAQ; reduced-motion works; build passes.
