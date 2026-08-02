# Nimbus Landing Page — Design System

Extracted from `~/Downloads/Nimbus Landing Page Design/` (Figma Make output, React + Vite + Tailwind v4). This document is the single source of truth for the landing page in `apps/web`. All values below are copied 1:1 from the source design; the implementation converts the original inline styles to Tailwind utility classes.

## Brand Overview

- **Name:** Nimbus
- **Tone:** calm, editorial, engineering-focused. Serif display headlines (DM Serif Display) contrasted with a clean sans body (Instrument Sans).
- **Personality:** warm off-white canvas (`#f7f7f2`), dark ink text (`#0e0f0c`), one signature acid-green accent (`#b2c248`).
- **Language:** direct, no hype. "Ship without the ticket overhead." / "Your team is already moving too fast for Jira."
- **Light-only:** the design has no dark mode.

## Design Tokens

### Colors

| Token | Value | Usage |
|---|---|---|
| `bg` | `#f7f7f2` | page background, app shell |
| `ink` | `#0e0f0c` | primary text, dark buttons, logo strokes |
| `ink-mid` | `#292929` | secondary text (nav links, card titles, body emphasis) |
| `ink-muted` | `#6b6b63` | muted text (paragraphs, meta, footer links) |
| `border` | `#e3e3e3` | all 1px borders, dividers, step numbers, quote icon |
| `accent` | `#b2c248` | primary CTA background, logo mark, column dot, live dot |
| `accent-dark` | `#8fa01a` | accent hover state, italic emphasis in headlines, CTA band borders |
| `card` | `#ffffff` | cards, panels, strips, footer background |
| `band` | `#b2c248` | CTA band background (same as accent) |
| `board` | `#fafaf6` | kanban board background, feature card hover |
| `logo` | `#b0b0a4` | logo-strip wordmarks |

**System / decorative colors (not tokens):**

| Color | Usage |
|---|---|
| `#e8d5b7` | tag chip — Security |
| `#d4e8d7` | tag chip — UX |
| `#d7e0f5` | tag chip — Infra |
| `#e5eab0` | tag chip — Feature; Features section tag; test block fill |
| `#fce4d4` | tag chip — Auth |
| `#8b7fd4` | kanban column dot — In Review |
| `#3dba78` | kanban column dot — Done |
| `#f87171` / `#fbbf24` / `#4ade80` | board header "traffic light" dots |
| `#d1d1c8` | scrollbar thumb |
| `#e3e3e3` | default avatar background |

### Typography

Two font families, loaded via `next/font/google` (self-hosted):

- **Display / Serif:** `DM Serif Display` — weight 400 only. Used for: logo wordmark, H1/H2 headlines, large step numbers, testimonial quotes (italic), CTA band headline. Headlines use `fontWeight: 400`, italic for the emphasized word (`<em>`).
- **Body / Sans:** `Instrument Sans` — weights 400/500/600. Used for everything else.

| Element | Family | Size | Line-height | Other |
|---|---|---|---|---|
| H1 (hero) | serif | `clamp(44px, 7vw, 76px)` | 1.05 | `letter-spacing: -0.02em` |
| H2 (sections) | serif | `clamp(28px, 4vw, 40px)` | 1.1 | `letter-spacing: -0.02em` |
| H2 (CTA band) | serif | `clamp(32px, 5vw, 52px)` | 1.08 | `letter-spacing: -0.02em` |
| Logo wordmark | serif | 18px (nav) / 16px (footer) | — | `letter-spacing: -0.01em` (nav) |
| Step number | serif | 40px | 1 | color `border` |
| Hero paragraph | sans | 18px | 1.65 | color `ink-muted` |
| Body / card body | sans | 14–16px | 1.65 | — |
| Card title (issue) | sans | 13px, w500 | 1.4 | color `ink` |
| Section eyebrow | sans | 13px, w500 | — | uppercase, `letter-spacing: 0.06em`, `ink-muted` |
| Nav link / footer link | sans | 14px, w500/400 | — | nav `opacity: 0.8 → 1` on hover |
| Buttons | sans | 15px, w600 (primary) / w500 (secondary) | — | — |
| Tag chip | sans | 11px, w500 | — | `letter-spacing: 0.02em` |
| Board meta / ids | sans | 11–12px | — | `ink-muted` |

### Spacing & Layout

- **Page container:** `max-width: 1160px`, centered, horizontal padding `24px`.
- **Section vertical padding:** `80px` (hero top: 80, bottom: 64) / `88px` (features, how-it-works, testimonials, CTA band).
- **Nav height:** `56px`.
- **Gap scale used:** 6, 8, 10, 12, 20, 24, 28, 32, 36, 40, 48, 56.
- **Grids:** features/testimonials `repeat(auto-fit, minmax(280px, 1fr))`; how-it-works `repeat(auto-fit, minmax(240px, 1fr))`; kanban columns `repeat(4, 1fr)` with `min-width: 170px` per column; footer `2fr repeat(3, 1fr)`.

### Radii

| Value | Usage |
|---|---|
| `8px` | buttons (nav), issue cards, feature icons |
| `10px` | hero / CTA band buttons |
| `12px` | kanban board, feature grid, testimonial cards |
| `999px` | pills (announcement badge, tag chips, avatars) |

### Borders & Shadows

- **Borders:** `1px solid #e3e3e3` everywhere; CTA band uses `1px solid #8fa01a` (accent-dark) top/bottom.
- **Board shadow:** `0 2px 12px rgba(14, 15, 12, 0.06)`.
- **Testimonial hover shadow:** `0 4px 20px rgba(14, 15, 12, 0.07)` (appears on hover only).

### Motion / Interaction

- Buttons: background transitions `0.15s` (accent → accent-dark on hover).
- Secondary buttons: border color transitions `0.15s` (border → accent / ink).
- Feature cards: background `#fff → #fafaf6` on hover (`0.15s`).
- Testimonial cards: box-shadow appears on hover (`0.15s`).
- Footer links: `ink-muted → ink` on hover (`0.15s`).
- Nav: `position: sticky; top: 0; z-index: 50; background: rgba(247, 247, 242, 0.92); backdrop-filter: blur(12px)`.
- `scroll-behavior: smooth` on `html`.

## Component Specifications

### 1. Nav
Sticky bar, 56px, bottom border, blurred translucent bg. Contents: logo (mark + wordmark), 4 links (`Features`, `Docs`, `Pricing`, `Changelog`), `Sign in` text link, `Get started` accent button (8px radius, 7px 18px padding).
- **Desktop:** links visible (`hide-mobile` class in source).
- **Mobile:** links hidden in source; **implementation adds a working hamburger menu** (not in source) to make mobile navigable — same visual language.

### 2. Hero
Max-width 1160, padding `80px 24px 64px`. Stack (max-width 680):
- Announcement pill: border, white bg, `999px` radius, green dot + "Now in open beta — free for up to 5 members".
- H1 (clamp 44–76px, serif): "Ship without the / *ticket overhead.*" — the emphasized word is italic `accent-dark`.
- Paragraph (18px, `ink-muted`): one-liner positioning copy.
- Buttons: `Start free` (accent, 10px radius, 12px 28px) + `Watch demo` (transparent, border, play icon).
- Below: full `KanbanBoard`.

### 3. KanbanBoard
Panel with `board` bg, 12px radius, border, shadow. Header: white bg, bottom border, 3 traffic-light dots, meta "Nimbus · Atlas workspace · Sprint 12". Body: 4 columns (Backlog / In Progress / In Review / Done), each with colored status dot, label, issue count, and issue cards. Columns separated by 1px borders; horizontal scroll on small screens (`min-width: 170px`).

### 4. IssueCard
White card, 1px border, 8px radius, padding `10px 12px`. Title (13px w500), row of `id` (11px `ink-muted`) + `Tag`, `Avatar` (20px) right-aligned.

### 5. Tag
Pill chip: custom bg color, `ink-mid` text, 11px w500, `letter-spacing: 0.02em`, padding `2px 8px`, radius 999px.

### 6. Avatar
Circle, dynamic size (default 24px, 20px in issue cards, 36px in testimonials), background `#e3e3e3` or per-data color, initials at `40%` of size, w600 `ink-mid`.

### 7. LogoStrip
White band, top+bottom borders. "Trusted by teams who ship" eyebrow (uppercase), then 6 wordmarks (`Vercel`, `Supabase`, `Railway`, `Fly.io`, `Render`, `Neon`) in `logo` color, 15px w600, gap 36px, wrap-centered.

### 8. Features
Eyebrow "Features" + H2 "Everything your team needs. Nothing it doesn't." Grid (`auto-fit minmax(280px, 1fr)`, gap 1px, border, 12px radius): 3 cards, white bg, hover `board`. Each: 22px line icon (accent strokes), title (16px w600), body (14px `ink-muted`), `Tag` chip (`#e5eab0`).

### 9. HowItWorks
White band, top+bottom borders. Eyebrow + H2 "Up and running in minutes." 3 steps: huge serif number (40px, `border` color) with connector line between steps (hidden on mobile), title (17px w600), body (14px `ink-muted`).

### 10. Testimonials
Eyebrow + H2 "From teams who switched." Grid (`auto-fit minmax(280px, 1fr)`, gap 20): white cards, 12px radius, padding `32px 28px`, hover shadow. Quote icon (`border` color), serif italic quote, footer row: `Avatar` 36px + name (14px w600) + role (13px `ink-muted`).

### 11. CTABand
`band` background, `accent-dark` top/bottom borders. Centered stack: H2 (clamp 32–52px) "Your team is already moving too fast for Jira.", paragraph (17px, `ink-mid`, max-width 440), buttons: `Start free — no card needed` (ink bg, `bg` text, hover opacity 0.85) + `Read the docs →` (transparent, `ink` text, `rgba(14,15,12,0.3)` border → solid on hover).

### 12. Footer
White, top border. Layout: brand column (`2fr`) + 3 link groups (`Product`, `Developers`, `Company` — 4 links each) + social icons (GitHub, X, Discord). Bottom row: copyright "© 2026 Nimbus, Inc. All rights reserved." + `Privacy` / `Terms` / `Cookies`.
- **Desktop:** `2fr repeat(3, 1fr)`, gap 40.
- **< 768px:** 2 columns.
- **< 520px:** 1 column.

## Breakpoints

| Breakpoint | Behavior |
|---|---|
| ≥ 768px (default) | nav links visible; footer 4-col grid; how-it-works connector lines visible |
| < 768px | nav links hidden (hamburger replaces them in implementation); footer → 2 cols |
| < 520px | footer → 1 col |

## Data Models

```ts
type KanbanColumn = { id: string; label: string; color: string; issues: KanbanIssue[] };
type KanbanIssue  = { id: string; title: string; tag: string; tagColor: string; assignee: string };
type Testimonial  = { quote: string; name: string; role: string; initials: string; color: string };
type HowStep      = { step: string; title: string; body: string };
```

- **Board:** 4 columns, 11 issues total (Backlog 3, In Progress 3, In Review 2, Done 3).
- **Logos:** `["Vercel", "Supabase", "Railway", "Fly.io", "Render", "Neon"]`.
- **Testimonials:** 3 (Priya Nair / Capsule, Marcus Reid / Fieldwork Labs, Alinta Watson / Luma).
- **Steps:** 3 (01 Create your workspace, 02 Invite your team, 03 Track and ship).

## Icons

All inline SVG (`viewBox` 22×22 for features, 16×16 play, 24×18 quote, 18×18 socials, 28×28 logo mark):
- **Logo mark:** rounded square (`rx=7`) in `accent`, a swooping "n" curve in `ink` stroke + dot.
- **Features:** kanban-columns glyph, person/team glyph, token/session glyph — all `accent` strokes, `#e5eab0` fills.
- **Socials:** GitHub, X, Discord — `fill: currentColor`, sized 18px, `ink-muted` → `ink` on hover.

## Implementation Notes (source → `apps/web`)

- Original single-file `App.tsx` (599 lines, inline `style={{}}`) is split into one file per component under `apps/web/components/landing/`.
- Inline styles → exact-value Tailwind utilities (arbitrary values like `text-[13px]`, `grid-cols-[repeat(auto-fit,minmax(280px,1fr))]`).
- JS `onMouseEnter/onMouseLeave` hover handlers → `hover:` variants.
- Inline `<style>` responsive rules (`.hide-mobile`, `.footer-grid`) → Tailwind responsive variants.
- Dynamic sizes (avatar) keep inline `style` for width/height/font-size.
- Fonts: Google Fonts CDN import → `next/font/google` (self-hosted).
- All links are `#` placeholders (unchanged from design).
- New: functional hamburger menu for mobile nav (state via `useState`).
