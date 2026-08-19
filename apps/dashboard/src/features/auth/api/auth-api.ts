import type {
  AcceptInviteInput,
  AvatarUploadInput,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResendVerificationInput,
  ResetPasswordInput,
  UpdateProfileInput,
  UserResponse,
  VerifyEmailInput,
} from "@nimbus/types/types/auth.js";
import { apiFetch } from "../../../lib/api";

/** The workspace membership granted by `POST /auth/accept-invite`. */
export interface AcceptInviteMembership {
  id: string;
  workspaceId: string;
  userId: string;
  role: "admin" | "member";
  joinedAt: string;
}

/** Result of `POST /auth/accept-invite` — the new session plus membership. */
export interface AcceptInviteResult {
  user: UserResponse;
  membership: AcceptInviteMembership;
}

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

/**
 * `PATCH /auth/profile` — updates the current user's `name` and/or `email`.
 * Resolves with the updated user. Rejects with a 409 `ApiError` if the new
 * name or email collides with another account.
 */
export function updateProfile(
  input: UpdateProfileInput,
): Promise<UserResponse> {
  return apiFetch<UserResponse>("/auth/profile", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

/**
 * `POST /auth/change-password` — verifies the current password and replaces it
 * with `newPassword`. Revokes the session server-side (the API clears the auth
 * cookies), so the caller must sign the user out afterwards. Rejects with a
 * 401 `ApiError` when the current password is wrong.
 */
export function changePassword(input: ChangePasswordInput): Promise<void> {
  return apiFetch<void>("/auth/change-password", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/**
 * `POST /auth/verify-email` — consumes the one-time token from the email link
 * and marks the account verified. Rejects with a 400 `ApiError` for invalid,
 * expired, or already-used links.
 */
export function verifyEmail(input: VerifyEmailInput): Promise<UserResponse> {
  return apiFetch<UserResponse>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/**
 * `POST /auth/forgot-password` — always resolves regardless of whether the
 * account exists (anti-enumeration). A reset link is only emailed to verified
 * accounts.
 */
export function forgotPassword(input: ForgotPasswordInput): Promise<void> {
  return apiFetch<void>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/**
 * `POST /auth/reset-password` — consumes the one-time token from the email
 * link, sets a new password, and revokes the user's sessions. Rejects with a
 * 400 `ApiError` for invalid/expired links or reusing the current password.
 */
export function resetPassword(input: ResetPasswordInput): Promise<void> {
  return apiFetch<void>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/**
 * `POST /auth/resend-verification` — reissues a verification email for an
 * existing, unverified account. Always resolves (anti-enumeration).
 */
export function resendVerification(
  input: ResendVerificationInput,
): Promise<void> {
  return apiFetch<void>("/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/**
 * `POST /auth/accept-invite` — completes an email workspace invite for a
 * provisioned account: sets the password, verifies the email, joins the
 * workspace, and establishes a session (both auth cookies). The 401-handler
 * must not refresh here: like the other pre-auth endpoints, an invalid token
 * is a normal outcome, not a revoked session.
 */
export function acceptInvite(
  input: AcceptInviteInput,
): Promise<AcceptInviteResult> {
  return apiFetch<AcceptInviteResult>("/auth/accept-invite", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export interface AvatarResponse {
  avatarUrl: string | null;
}

/**
 * `POST /auth/me/avatar` — uploads a new avatar from a base64 data URL.
 * Rejects with a 503 `ApiError` when the server has no ImageKit configured.
 */
export function uploadAvatar(
  input: AvatarUploadInput,
): Promise<AvatarResponse> {
  return apiFetch<AvatarResponse>("/auth/me/avatar", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** `DELETE /auth/me/avatar` — removes the current user's avatar. */
export function removeAvatar(): Promise<AvatarResponse> {
  return apiFetch<AvatarResponse>("/auth/me/avatar", { method: "DELETE" });
}
