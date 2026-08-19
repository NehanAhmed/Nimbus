## Invite by Email

Extend the existing single-use invite-link flow in `@apps/api` and `@apps/dashboard` (roadmap #13): let admins invite a specific email address — pending membership for existing users, auto-created unverified accounts for new users — and deliver the join link through the existing Resend email service instead of copy-pasting links.

# What you have to build

- **Schema (`packages/types`)**
  - `generateWorkspaceInviteSchema` gains an optional `email` (reuses `emailSchema` from `schemas/auth.js`). When absent, the endpoint behaves exactly as today (return the token for copy-paste).
  - New `acceptInviteSchema`: `{ inviteId, token, name, password }` — shared by the accept-invite page and the API.
  - `AcceptInviteInput` exported from `types/auth.ts`.
- **DB migration**
  - `workspace_invites` gains nullable `email` (text) and `invitee_id` (uuid, FK → users, nullable — a user may be deleted before accepting).
  - Generate with `bunx drizzle-kit generate` from `apps/api`, apply with `bun scripts/apply-sql.ts`. **Never `drizzle-kit push`** (would revert the `issues.search_vector` generated column).
- **API**
  - `POST /workspace/:workspaceId/invite` with `email`:
    - Resolves the invitee: existing user → `needsAccount = false`; unknown email → **auto-provision** a user with a derived unique name (`deriveInviteeName` from the email local part, `findFreeName` loop for collisions) and the `INVITE_PENDING_PASSWORD_HASH` sentinel hash. A `23505` race on provision → re-select.
    - `409` when the email already belongs to a workspace member.
    - Existing members never receive a second invitation; pending invitee → reuse the outstanding invite (uniform `201`).
    - Email invites **never return the token** in the response — `{ inviteId, email, needsAccount }`. The link is delivered only by email.
    - Email the invite link via `sendWorkspaceInviteEmail` (`renderInviteEmail` in `services/email.service.ts`): `${appOrigin()}/${needsAccount ? "accept-invite" : "join"}?inviteId=…&token=…`.
    - If the invite insert fails after provisioning, delete the provisioned user (manual compensation — the neon driver has no transactions).
  - `POST /auth/accept-invite` (public, `authLimiter`):
    - Validates the bcrypt token; `404` unknown invite, `401` bad token, `410` expired.
    - `400` when the invite targets an existing account (`invitee_id` set) — the invitee must sign in and use the join link. Blocks signing up *through* the sentinel hash: `400` unless `user.password_hash` is exactly `INVITE_PENDING_PASSWORD_HASH`.
    - `409` already a member.
    - Retry-safe ordering (no transactions): (1) update user (`password_hash`, `name`, `email_verified = true`, `email_verified_at`), (2) insert membership, (3) delete invite — compensate by deleting the membership if step 3 fails.
    - On success: issue access + refresh tokens (httpOnly cookies), publish `member.added`, audit `member_joined`, return `{ user, membership }` `201`.
- **Security**
  - `INVITE_PENDING_PASSWORD_HASH` (a real bcrypt dummy hash in `utils/password.ts`) is the gate that lets `accept-invite` mutate a profile; an admin password reset changes the hash, so the invite becomes unusable — invitees must use the join-link path instead.
  - Email invites never expose the token over HTTP, so a leaked response can't be used.
- **Frontend (`apps/dashboard`)**
  - `create-invite-dialog`: optional email field; after a successful email invite show a sent state (link copied to clipboard only for non-email invites); handle `403`/`409`/`429` distinctly.
  - New public page `/accept-invite?inviteId=…&token=…` — name + password form for auto-provisioned invitees; on success, sign the user in and navigate to the joined workspace.
  - `auth-context` gains `acceptInvite()` (clears session caches, seeds the profile cache, returns the new session + membership).
  - `/auth/accept-invite` added to `NO_REFRESH_PATHS` (public route must not trigger the silent-refresh loop).
  - Members page: invite rows display the target email (or "Invite link" when none).
- **Env**: no new vars — reuses `RESEND_API_KEY` / `EMAIL_FROM` and the existing dev fallback (log the rendered link when no key).

Follow the existing route/controller/helper structure and patterns (see the invite + auth modules). Add the API surface to `@docs/API.md` and tick the boxes in `@docs/Nimbus-API-Checklist.md`. Write professional, production-ready, industry-level code. Keep everything separate and structured.