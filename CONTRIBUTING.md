# Contributing to Nimbus

Thank you for your interest in contributing to Nimbus. This document outlines how to set up the project, the standards we hold code to, and the process for landing changes. Please read it before opening a pull request.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Ways to Contribute](#ways-to-contribute)
- [Prerequisites](#prerequisites)
- [Project Setup](#project-setup)
- [Development Workflow](#development-workflow)
- [Verification Pipeline](#verification-pipeline)
- [Architecture Overview](#architecture-overview)
- [Coding Conventions](#coding-conventions)
- [Spec-Driven Workflow](#spec-driven-workflow)
- [Branching and Pull Requests](#branching-and-pull-requests)
- [Commit Guidelines](#commit-guidelines)
- [Review Checklist](#review-checklist)

## Code of Conduct

Be respectful, constructive, and professional in all interactions. Harassment, discrimination, or any other unprofessional conduct will not be tolerated. Report violations to the maintainers.

## Ways to Contribute

- **Report bugs** — open an issue with a clear title, steps to reproduce, expected behavior, and actual behavior.
- **Suggest features** — open an issue describing the problem you are solving and a proposed approach.
- **Write code** — take on an open issue or an item in the product plan (`docs/Nimbus-PRD.md`), then follow the workflow below.
- **Improve documentation** — fix typos, clarify setup steps, or expand the docs.

## Prerequisites

- **Bun 1.3.14+** — the package manager for this repository. Do not use npm, pnpm, or yarn; lockfile is `bun.lock`.
- **Node.js 18+**
- **PostgreSQL** — for local development, a Neon serverless database works out of the box (see `.env.example`).
- **Redis** (optional) — used for the rate-limit store. The API falls back to an in-memory store when Redis is unavailable.

## Project Setup

1. Clone the repository and install dependencies:

   ```sh
   bun install
   ```

2. Create the API environment file. `src/config.ts` loads `.env` and `.env.local` from `apps/api/` (in that order) and throws at boot if `DATABASE_URL`, `JWT_ACCESS_SECRET`, or `JWT_REFRESH_SECRET` are missing:

   ```sh
   cp apps/api/.env.example apps/api/.env.local
   ```

   Required variables: `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`. Optional: `PORT`, `NODE_ENV`, `REDIS_URL`, `WEB_APP_ORIGIN` (comma-separated CORS allowlist). Never commit real secrets.

3. Apply the database schema:

   ```sh
   cd apps/api
   bunx drizzle-kit push
   ```

   Migrations are generated with `bunx drizzle-kit generate` and applied manually with `push` or `migrate`. There is no migrate-on-boot script.

## Development Workflow

Run the development servers from the repository root:

```sh
turbo dev                  # all apps
turbo dev --filter=api     # API only (port 4000)
turbo dev --filter=web     # web app only (port 3000)
```

When adding a new endpoint, follow the existing route structure:

1. Define the request schema in `packages/types/src/schemas/` (never in the API).
2. Add the controller in `apps/api/src/controllers/`.
3. Register the route in `apps/api/src/routes/` with rate limiter, `authMiddleware`, and `requireWorkspaceRole(...)`.

## Verification Pipeline

There is no test framework in this repository. Verification is lint, type-check, build, and manual testing.

Run in this order:

```sh
turbo lint
turbo check-types
turbo build
```

- **Lint** uses ESLint with `--max-warnings 0` — a single warning fails the task. Fix warnings, do not suppress them.
- **check-types** for Next.js apps runs `next typegen && tsc --noEmit`; the API and packages run plain `tsc --noEmit`.
- **Build** must pass with no errors before a pull request can be merged.

## Architecture Overview

- **Monorepo** — Turborepo with workspaces at `apps/*` and `packages/*`.
- **`apps/api`** — Express 5 + TypeScript. Pure ESM (`"type": "module"`): all relative imports require the `.js` extension (e.g. `./routes/auth.js`). Route groups: auth, workspace (workspaces + members + invites), and issues.
- **`packages/types` (`@nimbus/types`)** — shared Zod schemas and TypeScript types. The API imports schemas from here; update schemas here, not in the API.
- **Database** — Drizzle ORM against Neon Postgres (serverless HTTP driver). Schema lives in `apps/api/src/db/schema.ts`.
- **Authentication** — JWT access + rotating refresh tokens in httpOnly cookies. `authMiddleware` silently refreshes expired access tokens (without rotating the refresh token); rotation happens in the dedicated `POST /auth/refresh` route to avoid write races.
- **RBAC** — role hierarchy `owner > admin > member` (`apps/api/src/helpers/rbac.ts`). All workspace routes are guarded by `requireWorkspaceRole(minRole)`.

## Coding Conventions

- **Zod schemas** belong in `@nimbus/types`, never in the API. Import via subpaths like `@nimbus/types/schemas/workspace.js`.
- **No transactions.** The Neon HTTP driver does not support `db.transaction` (it throws at runtime). Multi-write operations must be sequential awaits with manual compensation — see `createWorkspace` for the reference pattern.
- **RBAC first.** Every workspace route gets `requireWorkspaceRole("member" | "admin" | "owner")` with the minimum role as a literal. Never pass arrays of roles. Cross-role management uses `outranks(actor, target)`.
- **Rate limiting.** Apply `authLimiter`, `generalLimiter`, `workspaceReadLimiter`, or `workspaceWriteLimiter` per route group (reads vs. writes are limited separately). The Redis store is attached only if `REDIS_URL` connects; otherwise limits reset on restart.
- **API responses.** Use `sendSuccess` / `sendError` from `helpers/api.helper.ts`; every response follows the `ApiResponse` shape (`success`, `message`, `data | error`).
- **Error handling.** Uncaught errors are handled by the global error middleware in `src/app.ts`. Do not leak stack traces or internals to clients.
- **Secrets.** Never log or commit JWT secrets, `DATABASE_URL`, or `.env*` files (they are gitignored).
- **Formatting.** Prettier with defaults — `bun run format` from the root.

## Spec-Driven Workflow

Feature work is handed off as numbered spec files in `specs/` (e.g. `01-auth.md`). When implementing a spec:

1. Read the spec and the relevant sections of `docs/Nimbus-PRD.md` and `docs/Nimbus-API-Checklist.md`.
2. Implement the feature following the route/controller/schema structure described above.
3. Run the verification pipeline and, when the work is complete, consider adding a new numbered spec for the next feature.

## Branching and Pull Requests

- Work on a descriptive feature branch: `feature/<short-name>` or `fix/<short-name>`.
- Keep changes focused: one logical change per pull request. Large features should be split into reviewable steps.
- Before opening a pull request, verify:
  - The verification pipeline passes locally.
  - No secrets or `.env*` files are committed.
  - The pull request description explains what changed and why, and references any related issue or spec.
- Pull requests are merged after review. Keep history clean — no merge commits on the main branch.

## Commit Guidelines

Write descriptive commit messages that explain what changed and why. The repository does not enforce a prefix convention, but messages should be complete sentences in the past tense:

```sh
git commit -m "Added workspace invite revocation endpoint"
```

Group related changes in a single commit, and commit only the files that belong to the change.

## Review Checklist

- [ ] Lint passes with zero warnings
- [ ] Type-check passes
- [ ] Build passes
- [ ] All routes have rate limiter, auth, and RBAC guards where applicable
- [ ] Schemas live in `@nimbus/types`, not in the API
- [ ] Multi-write logic follows the no-transaction compensation pattern
- [ ] Responses use `sendSuccess` / `sendError`
- [ ] No secrets, stack traces, or internal details exposed
