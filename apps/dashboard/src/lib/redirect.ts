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
