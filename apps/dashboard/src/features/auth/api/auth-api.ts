import type { LoginInput, RegisterInput, UserResponse } from "@nimbus/types/types/auth.js";
import { apiFetch } from "../../../lib/api";

/**
 * `POST /auth/register` — creates an account and sets both auth cookies.
 * Resolves with the new user (the session is established by the cookies).
 */
export function registerUser(input: RegisterInput): Promise<UserResponse> {
  return apiFetch<UserResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/**
 * `POST /auth/login` — authenticates and sets both auth cookies.
 * Rejects with a 401 `ApiError` on bad credentials.
 */
export function loginUser(input: LoginInput): Promise<UserResponse> {
  return apiFetch<UserResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/**
 * `POST /auth/refresh` — rotates the refresh token. Used by the API client's
 * single-flight 401 recovery; never needs to be called from components.
 */
export function refreshSession(): Promise<void> {
  return apiFetch<void>("/auth/refresh", { method: "POST" });
}

/**
 * `POST /auth/logout` — revokes the refresh token and clears both cookies.
 * Always succeeds at the HTTP layer, even for an already-invalid session.
 */
export function logoutUser(): Promise<void> {
  return apiFetch<void>("/auth/logout", { method: "POST" });
}

/** `GET /auth/profile` — the current authenticated user, or a 401 when logged out. */
export function fetchProfile(): Promise<UserResponse> {
  return apiFetch<UserResponse>("/auth/profile");
}
