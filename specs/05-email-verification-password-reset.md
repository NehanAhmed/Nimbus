## Email Verification & Password Reset

Add email verification and password reset to the existing JWT/cookie auth system in `@apps/api`, with email delivery via **Resend** and frontend wiring in `@apps/dashboard`.

# What you have to build

- **Email verification**
  - `register` creates the account **unverified** (`email_verified = false`) and emails a one-time verification link via Resend. **No session is created: no auth cookies are set** — the client shows a check-your-inbox step and the user signs in after verifying.
  - `POST /auth/verify-email` consumes the one-time token, marks the account verified (`email_verified = true`, `email_verified_at`), and is idempotent (re-verifying succeeds).
  - `login` blocks unverified accounts: after the password check passes, return `403` with `details: { code: "EMAIL_NOT_VERIFIED" }` and set **no** cookies.
  - `POST /auth/resend-verification` reissues a link for an existing, unverified account. Always returns a uniform `200`.
- **Password reset**
  - `POST /auth/forgot-password` always returns `200` (anti-enumeration). A reset link is only emailed to **verified** accounts — never unverified ones (prevents signup-takeover).
  - `POST /auth/reset-password` validates the token, rejects reusing the current password (`400`), hashes the new password, **revokes all sessions** (`refresh_token_hash = null`), consumes the token, and clears the auth cookies.
- **Token model**
  - Opaque tokens: `crypto.randomBytes(32)` → `base64url`. Stored **SHA-256 hashed** (mirror `hashRefreshToken`), never plaintext.
  - New `auth_tokens` table: `id` (uuid PK), `user_id` (FK→users), `type` (`email_verification` | `password_reset`), `token_hash` (unique), `expires_at`, `created_at`; indexes on `token_hash` (unique) and `(user_id, type)`.
  - TTLs: verification **24h**, reset **60m** (`@nimbus/types/constants.js`). Expiry enforced at lookup time.
  - Reissue (resend / forgot) **deletes** outstanding tokens of the same type first.
  - Unknown, expired, and consumed tokens all collapse into one uniform `400`.
- **Email change**: `PATCH /auth/profile` — when the email changes, set `email_verified = false`, `email_verified_at = null`, and email a fresh verification link in the same request.
- **`change-password`** also purges outstanding `password_reset` tokens for the user.
- **Rate limiting**: `emailLimiter` (3/min) on `forgot-password` + `resend-verification` (email-bombing protection); `authLimiter` on `verify-email` + `reset-password`. Registered with the Redis store like the other limiters.
- **Email service**: all Resend calls isolated behind `services/email.service.ts`. Sending must **never fail the request** — log and continue. Dev fallback: without `RESEND_API_KEY`, log the rendered link to the console. Production fails fast at boot without `RESEND_API_KEY` / `EMAIL_FROM` (see `src/config.ts`).
- **Migration**: `bunx drizzle-kit generate` from `apps/api`, apply with `bun scripts/apply-sql.ts`. **Never `drizzle-kit push`** (would revert the `issues.search_vector` generated column). Backfill existing accounts: `UPDATE users SET email_verified = true WHERE email_verified = false`.
- **Frontend (`apps/dashboard`)**
  - `/auth/verify-email?token=…` — verifies on mount (direct call, not a mutation — StrictMode), success → sign in, invalid/expired → resend form (prefilled from `?email=`).
  - `/auth/forgot-password` — email form → uniform "check your inbox" state.
  - `/auth/reset-password?token=…` — new-password form → success → sign in; missing token → "request a new link".
  - `/auth/login` — `403` + `details.code === "EMAIL_NOT_VERIFIED"` → navigate to `/auth/verify-email?email=…`.
  - `/auth/register` — unverified response → "check your inbox" panel with resend, instead of navigating into the app.
  - Profile page — "Email not verified" status + resend when applicable.
  - `/auth/verify-email` and `/auth/reset-password` are **public** (not `PublicOnly`) — a freshly registered user is signed-in-but-unverified and must still be able to use the link.
- Shared Zod schemas + constants in `@packages/types` (never in the API): `verifyEmailSchema`, `forgotPasswordSchema`, `resetPasswordSchema`, `resendVerificationSchema`; `userResponseSchema` gains `emailVerified` / `emailVerifiedAt`.

Follow the existing route/controller/helper structure and patterns (see the auth module). Add the API surface to `@docs/API.md` and check the box in `@docs/Nimbus-API-Checklist.md`. Env vars: `RESEND_API_KEY`, `EMAIL_FROM` (document in `apps/api/.env.example`).

Write professional, production-ready, industry-level code. Keep everything separate and structured.
