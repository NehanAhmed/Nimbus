/**
 * Resolves the WebSocket URL for the realtime connection.
 *
 * In development the browser connects to `ws(s)://<host>/ws`, which the Vite
 * dev proxy forwards to the API's upgrade handler (same-origin, so the
 * httpOnly `accessToken` cookie is sent automatically). In production set
 * `VITE_WS_URL` to the API's ws origin (e.g. `wss://api.example.com/`) —
 * the API accepts upgrades on any path, so a bare origin works.
 */
export function resolveWsUrl(): string {
  const override = import.meta.env.VITE_WS_URL;
  if (override) return override;

  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
}
