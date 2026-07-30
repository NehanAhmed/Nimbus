# Nimbus

**Work, without the weight.**

Nimbus is a fast, lightweight issue tracker built for teams who'd rather ship than click through menus.

---

## Project Details

**What it does**
Nimbus lets teams create a workspace, invite members, and track issues (bugs, tasks, features) through a simple workflow — Todo, In Progress, In Review, Done — on a realtime kanban board.

**Problem it solves**
Most issue trackers (Jira) are slow, cluttered, and overloaded with fields no one uses. Teams end up avoiding the tool instead of using it.

**What makes it different**
- Realtime by default — no refreshing, no polling
- Optimistic UI — actions feel instant, not laggy
- Minimal surface area — only what's needed to track work, nothing else

---

## Tech Stack

**Frontend:** Next.js, TypeScript, Tailwind, shadcn/ui, dnd-kit, Zustand

**Backend:** Node.js, Express, TypeScript

**Database:** PostgreSQL (Drizzle ORM), Redis (pub/sub + jobs)

**Other:** WebSocket (`ws`) for realtime sync, JWT + httpOnly cookies for auth, BullMQ for background jobs

**Deployment:** Vercel (frontend), Railway (backend), Neon (Postgres)

---

## Goal

**Product goal:** Give teams a fast, clean, distraction-free way to track and move work forward — without the overhead of heavier tools.

**Personal goal:** Demonstrate multi-tenant architecture, role-based access control, realtime systems, and optimistic concurrency — the layer of engineering skill that basic CRUD projects don't show.
