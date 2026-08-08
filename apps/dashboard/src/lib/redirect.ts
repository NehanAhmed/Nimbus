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
 * Resolves where to send the user after a successful login/register. Prefers
 * the location recorded by `RequireAuth` (`state.from`), then the sanitized
 * `?redirect=` param, then the dashboard.
 */
export function resolvePostAuthPath(
  location: Location,
  redirectParam: string | null,
): string {
  const from = (location.state as { from?: Location } | null)?.from;
  if (from?.pathname) {
    // Keep the search string so invite links (`/join?inviteId=…&token=…`)
    // survive the sign-in round-trip.
    return from.pathname + (from.search ?? "");
  }
  return safeRedirect(redirectParam) ?? "/";
}
