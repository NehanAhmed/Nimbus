# Nimbus — Agent Instructions

## Package manager

- **Bun** only. `bun install` (not npm/pnpm/yarn). Lockfile: `bun.lock`.
- Workspaces defined at root: `apps/*`, `packages/*`.

## Dev commands (run from root unless noted)

| Command | What |
|---|---|
| `turbo dev` | Dev servers for all apps |
| `turbo dev --filter=web` | Web app only (port 3000) |
| `turbo dev --filter=docs` | Docs app only (port 3001) |
| `turbo dev --filter=api` | API server only (port 4000 via `tsx watch`) |
| `turbo build` | Build all apps/packages |
| `turbo lint` | Lint all (ESLint v9 flat config; `--max-warnings 0` fails on warnings) |
| `turbo check-types` | Type-check all (Next.js apps run `next typegen && tsc --noEmit`) |
| `bun run format` | Prettier (no local config — uses defaults) |
| `turbo gen react-component` | Scaffold a new component via codegen (`@nimbus/ui` only) |

**Recommended order:** `turbo lint` → `turbo check-types` → `turbo build`

## Architecture

- **Turborepo monorepo** (turbo ^2.10.7) — two Next.js 16.2 apps, one Express app, three internal packages.
- `apps/web` — main app (Next.js 16, React 19, App Router)
- `apps/docs` — secondary Next.js app (port 3001)
- `apps/api` — Express 5 + TypeScript backend (port 4000 via `tsx watch`; build outputs to `dist/`)
- `packages/ui` (`@nimbus/ui`) — shared React components. Exports: `./*` → `./src/*.tsx`
- `packages/eslint-config` (`@nimbus/eslint-config`) — flat ESLint configs: `base`, `next-js`, `react-internal`
- `packages/typescript-config` (`@nimbus/typescript-config`) — shared tsconfigs: `base`, `nextjs`, `react-library`

## Current status

- **All code is the `create-turbo` starter boilerplate.** No custom application code exists yet.
- `docs/` contains the product plan for **Nimbus** — a realtime kanban issue tracker.
- Planned stack: Next.js + shadcn/ui + dnd-kit + Zustand (frontend), Express + WebSocket + PostgreSQL/Drizzle + Redis (backend).

## Quirks & gotchas

- **ESLint fails on warnings** — every `lint` script uses `--max-warnings 0`. Fix or suppress all warnings.
- **check-types for Next.js apps** is `next typegen && tsc --noEmit`, not just `tsc --noEmit`.
- **No `.env` files** committed. `turbo.json` lists `.env*` as build inputs — create `.env.local` in app directories.
- **No Prettier config** — uses Prettier defaults.
- **Dev is persistent & uncached** in `turbo.json` — does not block on other tasks.
- **Build outputs** are `.next/` (cached by turbo, minus cache and dev dirs) and `dist/` for the api app.
- **No CI/CD pipeline** configured yet.
