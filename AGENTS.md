# Nimbus — Agent Instructions

## Package manager

- **Bun** only. `bun install` (not npm/pnpm/yarn). Root `devEngines` pins bun 1.3.14. Lockfile: `bun.lock`. Node: `.nvmrc` = 24.14.1.
- Workspaces defined at root: `apps/*`, `packages/*`.

## Dev commands (run from root unless noted)

| Command | What |
|---|---|
| `turbo dev` | Dev servers for all apps (persistent, uncached in turbo.json) |
| `turbo dev --filter=web` | Web app only (port 3000) |
| `turbo dev --filter=docs` | Docs app only (port 3001) |
| `turbo dev --filter=api` | API server only (port 4000 via `tsx watch`) |
| `turbo build` | Build all apps/packages |
| `turbo lint` | Lint all (ESLint v9 flat config; `--max-warnings 0` fails on warnings) |
| `turbo check-types` | Type-check all |
| `bun run format` | Prettier (no local config — uses defaults) |
| `bun scripts/apply-sql.ts <file>` | (in `apps/api`) apply a raw SQL file — needed for the manual search-vector migration, see below |

**Recommended order:** `turbo lint` → `turbo check-types` → `turbo build`

**There is no test framework in this repo.** Verification is lint + type-check + build + manual testing.

## Architecture

- **Turborepo monorepo** (turbo ^2.10.7) — two Next.js 16.2 apps, one Express app, four internal packages.
- `apps/web` — Next.js 16, React 19, App Router, port 3000. **A finished marketing site, not boilerplate**: landing + pricing/about/contact/features/how-it-works/privacy/terms/security pages, Linear/Trello compare hub, glossary, and SEO infra (`robots.ts`, `sitemap.ts`, `manifest.ts`, `llms.txt`, `okf/*.md` knowledge-bundle routes, OG/Twitter images). Tailwind v4; motion via `framer-motion`; landing components live in `apps/web/components/landing/`, SEO content data in `apps/web/lib/site.ts`. The product (kanban board) is not built yet.
- `apps/docs` — secondary Next.js app (port 3001). Still create-turbo boilerplate.
- `apps/api` — Express 5 + TypeScript, **ESM** (`"type": "module"`): all relative imports need the `.js` extension (`./routes/auth.js`). Dev = `tsx watch`, build = `tsc` → `dist/`. Real code: auth, workspaces (workspaces, members, invites), issues, labels, activity log, plus **realtime** (WebSocket + Redis pub/sub — see below).
- `packages/types` (`@nimbus/types`) — shared Zod v3 schemas + TS types + `constants.ts` (roles). Exports `./*.js` → `./src/*.ts`. **The API imports from this; update schemas here, not in the API.**
- `packages/ui` (`@nimbus/ui`) — shadcn-style shared components. Exports `./*` → `./src/*.tsx`, plus `./styles.css` and `./lib/utils`. Styling comes from `src/styles/globals.css`, which the web app imports via `@source "../../../packages/ui/src"` — do not restyle components per-app.
- `packages/eslint-config` / `packages/typescript-config` — shared flat configs: `base`, `next-js`, `react-internal`; tsconfigs: `base`, `nextjs`, `react-library`.
- `docs/` — `Nimbus-PRD.md` (product plan), `Nimbus-API-Checklist.md` (endpoint checklist), `API.md` (endpoint reference), `DELETION_LOG.md` (append here when removing code/deps).
- `specs/` — numbered agent task specs (e.g. `02-labels.md`). New feature work is handed off as specs files; following a spec also means updating `docs/API.md` and ticking `docs/Nimbus-API-Checklist.md`.

## API specifics (hard-earned)

- **Env loading**: `src/config.ts` loads **both** `.env` and `.env.local` (in that order) from `apps/api/` and throws at boot if `DATABASE_URL`, `JWT_ACCESS_SECRET`, or `JWT_REFRESH_SECRET` are missing. `src/index.ts`, `src/db/index.ts`, `drizzle.config.ts`, and `scripts/apply-sql.ts` additionally read `.env.local`. One file (`.env.local`) is enough if it has everything. Template: `apps/api/.env.example` — vars: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `REDIS_URL`, `PORT`, `NODE_ENV`, `WEB_APP_ORIGIN` (comma-separated CORS allowlist, default `http://localhost:3000`), `TRUST_PROXY` (`"true"` only behind a proxy that overwrites `X-Forwarded-For`; default off). In production the API fails fast unless `WEB_APP_ORIGIN`, `TRUST_PROXY`, and `REDIS_URL` are set explicitly and JWT secrets are ≥32 chars. Never commit these (gitignored).
- **DB**: Drizzle via `drizzle-orm/neon-http` against Neon Postgres. Schema in `src/db/schema.ts`. Migrations live in `apps/api/migrations/` — generated with drizzle-kit (`bunx drizzle-kit generate` / `push` from `apps/api`); there is **no npm script** and no migrate-on-boot, so run migrations manually. `drizzle.config.ts` reads `.env.local`.
- **No transactions**: the neon-http driver has NO transaction support (`db.transaction` throws at runtime). Multi-write operations must be sequential awaits with manual compensation (see `createWorkspace` and `createIssue` label assignment — delete the created row if a follow-up insert fails).
- **Rate limiting**: `src/middleware/rate-limiter.ts` uses a Redis store only if `REDIS_URL` connects; otherwise it **silently falls back to in-memory** (limits reset on restart). Limiters: `authLimiter` (5/min), `generalLimiter` (100/min, applied globally in `app.ts`), `workspaceReadLimiter` (120/min), `workspaceWriteLimiter` (30/min) — apply reads vs. writes separately per route group.
- **Auth**: JWT access + rotating refresh tokens in httpOnly cookies; refresh tokens are stored **hashed** in the DB and reuse is detected on rotation. `src/middleware/auth.ts` silently refreshes expired access tokens **without rotating** the refresh token (rotation lives in the dedicated `POST /auth/refresh` route to avoid write races on parallel requests).
- **RBAC**: role hierarchy `owner > admin > member` via `helpers/rbac.ts` (`hasRole`, `outranks`; weights in `ROLE_WEIGHTS`). All workspace routes use `requireWorkspaceRole(minRole)` middleware (`middleware/workspace.ts`) — pass the minimum role as a literal (`"member"`/`"admin"`/`"owner"`), never arrays. Roles are typed via `WorkspaceRole` from `@nimbus/types/constants.js`. Cross-role management (changing/removing another member) uses `outranks(actor, target)`.
- **Realtime**: `src/index.ts` wraps the Express app in `createServer` + `initWebSocketServer(server)`; workspace events are published to Redis (`redis/publisher.ts`, channel `"workspace-events"` in `redis/channels.ts`) and forwarded to per-workspace WS subscriptions by `redis/subscriber.ts` → `realtime/ws.ts`. Event routing handles `member.removed` (kick + unsub the user), `workspace.deleted` (clear subscriptions). WS connections are auth-checked.
- **Search**: issue search uses Postgres full-text search + trigram substring matching — not ILIKE.
- DB tables already defined: users, workspaces, workspace_members, workspace_invites, issues, labels, issue_labels, activity_log. `issues.searchVector` is a tsvector **generated column** requiring a **manual SQL migration** (`migrations/manual_search_vector.sql`, applied with `bun scripts/apply-sql.ts`). Never regenerate this column from the schema — drizzle-kit push would revert it to plain text.

## Quirks & gotchas

- **ESLint fails on warnings** — every `lint` script uses `--max-warnings 0`. Fix or suppress all warnings.
- **check-types for Next.js apps** is `next typegen && tsc --noEmit`; the api and packages are plain `tsc --noEmit`.
- **No `.env` files** committed. `turbo.json` lists `.env*` as build inputs — create `.env.local` in app directories (see env-loading note above).
- **No Prettier config** — uses Prettier defaults.
- **No CI/CD pipeline** configured yet.
- **Build outputs** are `.next/` (cached by turbo, minus cache and dev dirs) and `dist/` for the api app.
- `turbo gen react-component` exists as `packages/ui`'s `generate:component` script but has **no generator config** in the repo — it errors out. Don't rely on it.

## Before Any Frontend and UI/UX Work

- Always read the `DESIGN.md` file first for the UI and theme instructions (Notion-inspired tokens: canvas-soft background, Montserrat headings + Arvo body, blue `primary`, sticker accent palette). Follow it properly.
- Use shadcn/UI or any other components from `@packages/ui`. Do not apply custom styling to the shadcn components (e.g. `rounded-*`, `h-*`, `w-*`, `p-*` or anything altering their design) — they follow `global.css`, which directly follows `DESIGN.md`.
- Use Tailwind theme colors, never hardcoded colors.
- Use all the frontend/UI/UX and web-design/animation skills installed in the project (`.agents/skills`, `.opencode/skills`) for any UI or frontend-related work.
- For animations use `framer-motion`, with browser-friendly, light, optimized, subtle, and sleek animations.

## Important Notes

- Do not overcomplicate the task
- Do not test the code you wrote by yourself but intead tell me that the taks has been done and then i will run the test and check it live and then tell you the things that are not working.

