import type { ApiResponse } from "@nimbus/types/types/api.js";

/**
 * Requests are namespaced under `/api` so the Vite dev proxy can route them
 * to the backend without colliding with SPA routes like `/auth/login` and
 * `/auth/register`. Override with `VITE_API_URL` for cross-origin deploys.
 */
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "/api";

/**
 * Dispatched on `window` when a request returns 401 and the refresh attempt
 * also failed (the session is genuinely gone). The auth layer listens for this
 * to reset session state and surface a friendly message.
 */
export const SESSION_EXPIRED_EVENT = "nimbus:session-expired";

/**
 * Endpoints that surface auth failures as part of their normal contract. A 401
 * from these must never trigger an automatic refresh-and-retry.
 */
const NO_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/change-password",
  "/auth/verify-email",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/resend-verification",
  "/auth/accept-invite",
];

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(
    status: number,
    message: string,
    code?: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /**
   * Returns the first error message for a field when the API rejects a request
   * with Zod field errors (e.g. a 400 from `/auth/login`).
   */
  fieldError(field: string): string | undefined {
    if (this.details && typeof this.details === "object") {
      const value = (this.details as Record<string, unknown>)[field];
      if (Array.isArray(value) && typeof value[0] === "string") {
        return value[0];
      }
      if (typeof value === "string") {
        return value;
      }
    }
    return undefined;
  }
}

/** Single in-flight refresh so concurrent 401s share one rotation request. */
let refreshInFlight: Promise<boolean> | null = null;

/**
 * Attempts to rotate the refresh token and obtain a fresh access token.
 * Returns `true` on success, `false` on failure. Single-flight: concurrent
 * callers share one in-flight request. Also used by the realtime client to
 * re-auth after the server closes a socket with `1008 "Session expired"`.
 */
export function tryRefreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json" },
    })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  return apiFetchWithRetry<T>(path, init);
}

async function apiFetchWithRetry<T>(
  path: string,
  init: RequestInit = {},
  isRetry = false,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    ...init,
  });

  const body: unknown = await response.json().catch(() => null);

  if (response.status === 401 && !isRetry && !NO_REFRESH_PATHS.includes(path)) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return apiFetchWithRetry<T>(path, init, true);
    }
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }

  if (!response.ok || !isApiResponse(body) || !body.success) {
    const message =
      isApiResponse(body) && body.message
        ? body.message
        : `Request failed with status ${response.status}`;
    throw new ApiError(
      response.status,
      message,
      isApiResponse(body) ? body.error : undefined,
      isApiResponse(body) ? body.details : undefined,
    );
  }

  return body.data as T;
}

function isApiResponse(value: unknown): value is ApiResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    "message" in value
  );
}
