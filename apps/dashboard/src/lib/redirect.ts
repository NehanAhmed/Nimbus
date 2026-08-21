import type { Location } from "react-router";

/**
 * Returns a path-safe redirect target or `null`. Only same-origin, non-`//`
 * absolute paths are accepted so a `?redirect=` param can never send the user
 * off-site (open-redirect protection).
 */
export function safeRedirect(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//")) return null;
  return value;
}

/**
 * Rebuilds a full path-safe URL string from a router `Location`, keeping the
 * search and hash so links like `/join?inviteId=…&token=…` survive a round
 * trip through an auth page. Returns `null` when the location has no usable
 * pathname.
 */
export function restoreLocation(
  location: Location | undefined,
): string | null {
  if (!location?.pathname) return null;
  return (
    location.pathname +
    (location.search ?? "") +
    (location.hash ?? "")
  );
}

const AUTH_REDIRECT_KEY = "nimbus:auth-redirect";
const INVITE_CONTEXT_KEY = "nimbus:invite-context";

interface InviteContext {
  inviteId: string;
  token: string;
}

/**
 * Persists an intended post-auth destination (e.g. a `/join?inviteId=…` link)
 * so it survives hopping through login → register → email verification. Router
 * `state` is dropped on each navigation and `sessionStorage` is per-tab (the
 * verification email link usually opens in a new tab), so `localStorage` is
 * used instead. Cleared on successful login and logout; only same-origin paths
 * are ever stored.
 */
export function rememberAuthRedirect(value: string | null | undefined): void {
  const safe = safeRedirect(value);
  if (!safe) return;
  try {
    localStorage.setItem(AUTH_REDIRECT_KEY, safe);
  } catch {
    // Storage unavailable (private mode / disabled) — the direct sign-in case
    // still works via `state.from`.
  }
}

/** Reads the persisted destination without clearing it. */
export function readAuthRedirect(): string | null {
  try {
    const value = localStorage.getItem(AUTH_REDIRECT_KEY);
    return value ? safeRedirect(value) : null;
  } catch {
    return null;
  }
}

/** Reads and clears the persisted destination. */
export function consumeAuthRedirect(): string | null {
  const value = readAuthRedirect();
  try {
    localStorage.removeItem(AUTH_REDIRECT_KEY);
  } catch {
    // no-op
  }
  return value;
}

/** Persists invite context (inviteId + token) so the join can be retried after
 * the full auth chain completes. Survives register → verify-email → login. */
export function rememberInviteContext(inviteId: string, token: string): void {
  try {
    localStorage.setItem(INVITE_CONTEXT_KEY, JSON.stringify({ inviteId, token }));
  } catch {
    // Storage unavailable — fallback to URL params
  }
}

/** Reads the persisted invite context without clearing it. */
export function readInviteContext(): InviteContext | null {
  try {
    const value = localStorage.getItem(INVITE_CONTEXT_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

/** Reads and clears the persisted invite context. */
export function consumeInviteContext(): InviteContext | null {
  const value = readInviteContext();
  try {
    localStorage.removeItem(INVITE_CONTEXT_KEY);
  } catch {
    // no-op
  }
  return value;
}

/**
 * Resolves where to send an authenticated user. Prefers the full location
 * recorded by `RequireAuth` (`state.from`), then the sanitized `?redirect=`
 * param, then the persisted auth redirect, then the dashboard. Read-only — it
 * never consumes the persisted redirect, so it is safe to call from render
 * paths like `PublicOnly`.
 */
export function resolveAuthenticatedDestination(location: Location): string {
  const from = (location.state as { from?: Location } | null)?.from;
  if (from?.pathname) {
    // Keep the search + hash so invite links (`/join?inviteId=…&token=…`)
    // survive the sign-in round-trip.
    return restoreLocation(from) ?? "/";
  }
  const redirect = new URLSearchParams(location.search).get("redirect");
  return safeRedirect(redirect) ?? readAuthRedirect() ?? "/";
}

/** Builds the join URL from stored invite context (for post-auth redirect). */
export function buildJoinUrlFromContext(): string | null {
  const ctx = readInviteContext();
  if (!ctx) return null;
  return `/join?inviteId=${encodeURIComponent(ctx.inviteId)}&token=${encodeURIComponent(ctx.token)}`;
}
