# Nimbus — Agent Instructions

## Package manager

- **Bun** only. `bun install` (not npm/pnpm/yarn). Root `devEngines` pins bun 1.3.14. Lockfile: `bun.lock`.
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
| `turbo gen react-component` | Scaffold a component via codegen (`@nimbus/ui` only) |

**Recommended order:** `turbo lint` → `turbo check-types` → `turbo build`

**There is no test framework in this repo.** Verification is lint + type-check + build + manual testing.

## Architecture

- **Turborepo monorepo** (turbo ^2.10.7) — two Next.js 16.2 apps, one Express app, four internal packages.
- `apps/web` — main product app (Next.js 16, React 19, App Router, port 3000). Still create-turbo boilerplate.
- `apps/docs` — secondary Next.js app (port 3001). Still create-turbo boilerplate.
- `apps/api` — Express 5 + TypeScript, **ESM** (`"type": "module"`): all relative imports need the `.js` extension (`./routes/auth.js`). Dev = `tsx watch`, build = `tsc` → `dist/`. Real code exists: auth + workspace (workspaces, members, invites) + issues routes.
- `packages/types` (`@nimbus/types`) — shared Zod v3 schemas + TS types. Exports `./*.js` → `./src/*.ts`. **The API imports from this; update schemas here, not in the API.**
- `packages/ui` (`@nimbus/ui`) — shared React components. Exports `./*` → `./src/*.tsx`
- `packages/eslint-config` / `packages/typescript-config` — shared flat configs: `base`, `next-js`, `react-internal`; tsconfigs: `base`, `nextjs`, `react-library`
- `docs/` — `Nimbus-PRD.md` (product plan: realtime kanban issue tracker) + `Nimbus-API-Checklist.md` + `API.md` (endpoint reference)
- `specs/` — numbered agent task specs (e.g. `01-auth.md`). New feature work is handed off as specs files; follow their structure and patterns when adding features.

## API specifics (hard-earned)

- **Env loading**: `src/config.ts` loads **both** `.env` and `.env.local` (in that order) from `apps/api/` and throws at boot if `DATABASE_URL`, `JWT_ACCESS_SECRET`, or `JWT_REFRESH_SECRET` are missing. `src/index.ts`, `src/db/index.ts`, and `drizzle.config.ts` additionally read `.env.local`. One file (`.env.local`) is enough if it has everything. Template: `apps/api/.env.example` — vars: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `REDIS_URL`, `PORT`, `NODE_ENV`, `WEB_APP_ORIGIN` (comma-separated CORS allowlist, default `http://localhost:3000`), `TRUST_PROXY` (`"true"` only behind a proxy that overwrites `X-Forwarded-For`; default off). In production the API fails fast unless `WEB_APP_ORIGIN`, `TRUST_PROXY`, and `REDIS_URL` are set explicitly and JWT secrets are ≥32 chars. Never commit these (gitignored).
- **DB**: Drizzle via `drizzle-orm/neon-http` against Neon Postgres. Schema in `src/db/schema.ts`. Migrations live in `apps/api/migrations/` — generated with drizzle-kit (`bunx drizzle-kit generate` / `push` from `apps/api`); there is **no npm script** and no migrate-on-boot, so run migrations manually. `drizzle.config.ts` reads `.env.local`.
- **No transactions**: the neon-http driver has NO transaction support (`db.transaction` throws at runtime). Multi-write operations must be sequential awaits with manual compensation (see `createWorkspace` — deletes the workspace if the owner membership insert fails).
- **Rate limiting**: `src/middleware/rate-limiter.ts` uses a Redis store only if `REDIS_URL` connects; otherwise it **silently falls back to in-memory** (limits reset on restart). Limiters: `authLimiter` (5/min), `generalLimiter` (100/min), `workspaceReadLimiter` (120/min), `workspaceWriteLimiter` (30/min) — apply reads vs. writes separately.
- **Auth**: JWT access + rotating refresh tokens in httpOnly cookies; `src/middleware/auth.ts` silently refreshes expired access tokens **without rotating** the refresh token (rotation lives in the dedicated `POST /auth/refresh` route to avoid write races on parallel requests). Route groups use `authLimiter`/`generalLimiter` — apply per route group.
- **RBAC**: role hierarchy `owner > admin > member` via `helpers/rbac.ts` (`hasRole`, `outranks`; weights in `ROLE_WEIGHTS`). All workspace routes use `requireWorkspaceRole(minRole)` middleware (`middleware/workspace.ts`) — pass the minimum role as a literal (`"member"`/`"admin"`/`"owner"`), never arrays. Roles are typed via `WorkspaceRole` from `@nimbus/types/constants.js`. Cross-role management (changing/removing another member) uses `outranks(actor, target)`.
- DB tables already defined: users, workspaces, workspace_members, workspace_invites, issues, labels, issue_labels, activity_log. Note `issues.searchVector` is a tsvector column that needs a **manual SQL migration** (generated column), not drizzle-kit.

## Quirks & gotchas

- **ESLint fails on warnings** — every `lint` script uses `--max-warnings 0`. Fix or suppress all warnings.
- **check-types for Next.js apps** is `next typegen && tsc --noEmit`; the api and packages are plain `tsc --noEmit`.
- **No `.env` files** committed. `turbo.json` lists `.env*` as build inputs — create `.env.local` in app directories (see env-loading note above).
- **No Prettier config** — uses Prettier defaults.
- **No CI/CD pipeline** configured yet.
- **Build outputs** are `.next/` (cached by turbo, minus cache and dev dirs) and `dist/` for the api app.

## Before Any Frotend and UI/UX Work

- Alway read the 'DESIGN.md' file for the UI and theme instructions. Follow it properly.
- Use Shadcn/UI or any other Components from @packages/ui. Do not apply any costum styling to the shadcn components. e.g: 'rounded-* h-* w-* p-*' or any costum styling that alters the design of the shadcn components because the components follow the global.css which is directly following the DESIGN.md file.
- Use tailwindcss theme colors no hardcodede colors.
- use all the frontend and UI/UX or web design related or animations skills installed in project for any UI or frontend related work.
- For the animations use motion and create browser-friendly light and optimized animations and subtle and sleek animations.
