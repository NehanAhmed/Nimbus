import type { Request, Response } from "express";
import { and, eq } from "drizzle-orm";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  resendVerificationSchema,
  avatarUploadSchema,
} from "@nimbus/types/schemas/auth.js";
import { acceptInviteSchema } from "@nimbus/types/schemas/workspace.js";
import type { UserResponse } from "@nimbus/types/types/auth.js";
import {
  EMAIL_VERIFICATION_TOKEN_TTL_MS,
  PASSWORD_RESET_TOKEN_TTL_MS,
} from "@nimbus/types/constants.js";
import { db } from "../db/index.js";
import {
  usersTable,
  authTokens,
  workspaceInvites,
  workspaceMembers,
} from "../db/schema.js";
import { hashPassword, comparePassword, INVITE_PENDING_PASSWORD_HASH } from "../utils/password.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashRefreshToken,
} from "../utils/jwt.js";
import {
  setAuthCookies,
  setAccessCookie,
  clearAuthCookies,
} from "../utils/cookies.js";
import { sendSuccess, sendError } from "../helpers/api.helper.js";
import { isUniqueViolation } from "../helpers/db.js";
import { createAuthToken, consumeAuthToken } from "../utils/tokens.js";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "../services/email.service.js";
import {
  AvatarNotConfiguredError,
  deleteAvatarImage,
  isImageKitConfigured,
  uploadAvatarImage,
} from "../services/imagekit.js";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";
import { logWorkspaceAudit } from "../helpers/audit.helper.js";
import bcrypt from "bcrypt";

// Compare against this placeholder hash when the email does not exist so the
// response time does not reveal whether an account is registered. Must use
// the same cost (BCRYPT_SALT_ROUNDS = 12) as real hashes, otherwise the two
// paths are still distinguishable by timing.
const DUMMY_PASSWORD_HASH =
  "$2b$12$7FDPJwQ2VqblOdaA5lyzkeUc88t/hyVQtIhv.AOelwDKuLgmxT3Oe";

// Machine-readable code the dashboard uses to route unverified logins into the
// verification/resend flow. The `details.code` is surfaced by ApiError.details.
const EMAIL_NOT_VERIFIED_CODE = "EMAIL_NOT_VERIFIED";

function toResponse(user: typeof usersTable.$inferSelect): UserResponse {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    emailVerifiedAt: user.emailVerifiedAt,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function register(req: Request, res: Response): Promise<Response> {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      "Invalid input",
      400,
      parsed.error.flatten().fieldErrors,
    );
  }

  const { email, password, name } = parsed.data;

  // Hash before the uniqueness checks so both the collision and success paths
  // do the same bcrypt work — the response time must not reveal whether an
  // identity is already registered.
  const passwordHash = await hashPassword(password);

  const [existing] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, email));

  const [existingName] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.name, name));

  // Deliberately indistinguishable from a schema-validation failure (same 400,
  // same message, no details) so the endpoint does not reveal which identities
  // are already taken.
  if (existing || existingName) {
    return sendError(res, "Invalid input", 400, {});
  }

  let user: typeof usersTable.$inferSelect | undefined;
  try {
    [user] = await db
      .insert(usersTable)
      .values({ email, name, passwordHash })
      .returning();
  } catch (error) {
    if (isUniqueViolation(error)) {
      return sendError(res, "Invalid input", 400, {});
    }
    throw error;
  }

  if (!user) {
    return sendError(res, "Failed to create user", 500);
  }

  // Issue a one-time verification token and email the link. A delivery failure
  // must not fail registration — the account exists and the user can resend.
  //
  // No session is created here: the account is unverified, so the user must
  // confirm the email before signing in. Deliberately no auth cookies — the
  // client should show a "check your inbox" step rather than enter the app.
  const verificationToken = await createAuthToken(
    user.id,
    "email_verification",
    EMAIL_VERIFICATION_TOKEN_TTL_MS,
  );
  await sendVerificationEmail(user.email, verificationToken);

  return sendSuccess(
    res,
    toResponse(user),
    "User registered successfully",
    201,
  );
}

export async function login(req: Request, res: Response): Promise<Response> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      "Invalid input",
      400,
      parsed.error.flatten().fieldErrors,
    );
  }

  const { email, password } = parsed.data;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email));

  // Always run bcrypt so missing-account responses take the same time.
  const valid = await comparePassword(
    password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );
  if (!user || !valid) {
    return sendError(res, "Invalid email or password", 401);
  }

  // Block unverified accounts before any token is issued. The structured 403
  // lets the client route into the verification/resend flow instead of a dead
  // end. No cookies are set on this path.
  if (!user.emailVerified) {
    return sendError(res, "Please verify your email before signing in", 403, {
      code: EMAIL_NOT_VERIFIED_CODE,
    });
  }

  const accessToken = signAccessToken({
    userId: user.id,
    email: user.email,
  });
  const refreshToken = signRefreshToken({
    userId: user.id,
  });

  await db
    .update(usersTable)
    .set({ refreshTokenHash: hashRefreshToken(refreshToken) })
    .where(eq(usersTable.id, user.id));

  setAuthCookies(res, accessToken, refreshToken);

  return sendSuccess(res, toResponse(user), "Logged in successfully");
}

/**
 * Completes an email workspace invite (roadmap #13). This is the entry point
 * from the invite email for provisioned accounts: it sets the password,
 * verifies the email, and joins the workspace in one request.
 *
 * Deliberately refuses to run for registered accounts (sentinel hash check):
 * otherwise a malicious admin could email an invite to a victim's existing
 * email address and the accept flow would silently overwrite their password.
 * Those invites are completed through the plain join flow instead, which
 * never touches credentials.
 *
 * The step order is retry-safe without transactions: credentials are set
 * first, membership second, invite consumption last (with compensation that
 * removes the membership if consuming the invite fails). A retried request
 * therefore converges rather than wedging.
 */
export async function acceptInvite(
  req: Request,
  res: Response,
): Promise<Response> {
  const parsed = acceptInviteSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      "Invalid input",
      400,
      parsed.error.flatten().fieldErrors,
    );
  }

  const { inviteId, token, name, password } = parsed.data;

  const [invite] = await db
    .select()
    .from(workspaceInvites)
    .where(eq(workspaceInvites.id, inviteId));

  if (!invite) {
    return sendError(res, "Invite not found", 404);
  }

  const valid = await bcrypt.compare(token, invite.tokenHash);
  if (!valid) {
    return sendError(res, "Invalid invite code", 401);
  }

  if (invite.expiresAt < new Date()) {
    return sendError(res, "Invite has expired", 410);
  }

  if (!invite.inviteeId) {
    // A share-link invite reached the accept flow (or the invitee email does
    // not match a provisioned account). Existing accounts use the join flow.
    return sendError(
      res,
      "This invite is for an existing account — sign in and use the join link instead",
      400,
    );
  }

  const [invitee] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, invite.inviteeId));

  if (!invitee || invitee.passwordHash !== INVITE_PENDING_PASSWORD_HASH) {
    return sendError(
      res,
      "This invite is for an existing account — sign in and use the join link instead",
      400,
    );
  }

  const existingMember = await getWorkspaceMembership(
    invitee.id,
    invite.workspaceId,
  );
  if (existingMember) {
    return sendError(res, "Already a member of this workspace", 409);
  }

  // Step 1: set credentials and verify the email.
  const passwordHash = await hashPassword(password);
  await db
    .update(usersTable)
    .set({
      passwordHash,
      name,
      emailVerified: true,
      emailVerifiedAt: new Date(),
    })
    .where(eq(usersTable.id, invitee.id));

  // Step 2: grant membership.
  const [member] = await db
    .insert(workspaceMembers)
    .values({
      workspaceId: invite.workspaceId,
      userId: invitee.id,
      role: invite.role,
    })
    .returning();

  if (!member) {
    return sendError(res, "Failed to join workspace", 500);
  }

  // Step 3: consume the single-use invite. If this fails, undo the
  // membership so the invitee can retry.
  try {
    await db.delete(workspaceInvites).where(eq(workspaceInvites.id, invite.id));
  } catch (error) {
    await db
      .delete(workspaceMembers)
      .where(eq(workspaceMembers.id, member.id));
    console.error("Failed to consume invite:", error);
    return sendError(res, "Failed to join workspace", 500);
  }

  // Sessions are issued here because the account is now verified — unlike
  // `register`, there is no separate email-verification step to gate on.
  const accessToken = signAccessToken({
    userId: invitee.id,
    email: invitee.email,
  });
  const refreshToken = signRefreshToken({ userId: invitee.id });
  await db
    .update(usersTable)
    .set({ refreshTokenHash: hashRefreshToken(refreshToken) })
    .where(eq(usersTable.id, invitee.id));
  setAuthCookies(res, accessToken, refreshToken);

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId: invite.workspaceId,
    event: {
      type: "member.added",
      data: member,
    },
  });

  await logWorkspaceAudit({
    workspaceId: invite.workspaceId,
    actorId: invitee.id,
    action: "member_joined",
  });

  const [updated] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, invitee.id));

  return sendSuccess(
    res,
    { user: toResponse(updated ?? invitee), membership: member },
    "Invite accepted — welcome to the workspace!",
    201,
  );
}

export async function verifyEmail(
  req: Request,
  res: Response,
): Promise<Response> {
  const parsed = verifyEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      "Invalid input",
      400,
      parsed.error.flatten().fieldErrors,
    );
  }

  const { token } = parsed.data;
  const entry = await consumeAuthToken("email_verification", token);

  // Unknown, expired, and already-consumed tokens all collapse into one
  // uniform error so the endpoint leaks nothing about which case occurred.
  if (!entry) {
    return sendError(
      res,
      "This verification link is invalid or has expired",
      400,
    );
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, entry.userId));

  if (!user) {
    return sendError(
      res,
      "This verification link is invalid or has expired",
      400,
    );
  }

  // The token row is intentionally NOT deleted: the endpoint is idempotent, so
  // re-clicking a verification link (client prefetches, StrictMode double
  // calls, stale tabs) must succeed. A spent verification token is harmless —
  // it can only ever mark an already-verified account as verified — and is
  // invalidated by expiry (24h) or a resend (which deletes outstanding rows).
  // Password-reset tokens, by contrast, are strict one-time use (see
  // reset-password).
  await db
    .update(usersTable)
    .set({ emailVerified: true, emailVerifiedAt: new Date() })
    .where(eq(usersTable.id, entry.userId));

  const [verified] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, entry.userId));

  return sendSuccess(
    res,
    verified ? toResponse(verified) : undefined,
    "Email verified successfully",
  );
}

export async function forgotPassword(
  req: Request,
  res: Response,
): Promise<Response> {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      "Invalid input",
      400,
      parsed.error.flatten().fieldErrors,
    );
  }

  // Always respond with the same success message regardless of whether the
  // account exists, is verified, or nothing happened — the endpoint must not
  // reveal whether an email is registered.
  const [user] = await db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      emailVerified: usersTable.emailVerified,
    })
    .from(usersTable)
    .where(eq(usersTable.email, parsed.data.email));

  // Only send to verified accounts: a password reset link would let an
  // attacker who registered with someone else's email take over the account
  // before the real owner verifies it.
  if (user && user.emailVerified) {
    const resetToken = await createAuthToken(
      user.id,
      "password_reset",
      PASSWORD_RESET_TOKEN_TTL_MS,
    );
    await sendPasswordResetEmail(user.email, resetToken);
  }

  return sendSuccess(
    res,
    undefined,
    "If an account exists for that email, we've sent a password reset link",
  );
}

export async function resetPassword(
  req: Request,
  res: Response,
): Promise<Response> {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      "Invalid input",
      400,
      parsed.error.flatten().fieldErrors,
    );
  }

  const { token, newPassword } = parsed.data;
  const entry = await consumeAuthToken("password_reset", token);

  if (!entry) {
    return sendError(res, "This reset link is invalid or has expired", 400);
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, entry.userId));

  if (!user) {
    return sendError(res, "This reset link is invalid or has expired", 400);
  }

  // Reject reusing the current password — a reset must actually change it.
  const samePassword = await comparePassword(newPassword, user.passwordHash);
  if (samePassword) {
    return sendError(
      res,
      "New password must be different from the current password",
      400,
    );
  }

  const passwordHash = await hashPassword(newPassword);

  // Single write that both sets the new password and revokes every session
  // (the model stores one refresh-token hash per user), then consume the
  // token and clear the current request's cookies.
  await db
    .update(usersTable)
    .set({ passwordHash, refreshTokenHash: null })
    .where(eq(usersTable.id, entry.userId));

  await db.delete(authTokens).where(eq(authTokens.id, entry.id));
  clearAuthCookies(res);

  return sendSuccess(res, undefined, "Password reset successfully");
}

export async function resendVerification(
  req: Request,
  res: Response,
): Promise<Response> {
  const parsed = resendVerificationSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      "Invalid input",
      400,
      parsed.error.flatten().fieldErrors,
    );
  }

  // Uniform response again: reissuing only happens for existing, unverified
  // accounts, but the caller cannot tell that anything different occurred.
  const [user] = await db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      emailVerified: usersTable.emailVerified,
    })
    .from(usersTable)
    .where(eq(usersTable.email, parsed.data.email));

  if (user && !user.emailVerified) {
    const verificationToken = await createAuthToken(
      user.id,
      "email_verification",
      EMAIL_VERIFICATION_TOKEN_TTL_MS,
    );
    await sendVerificationEmail(user.email, verificationToken);
  }

  return sendSuccess(
    res,
    undefined,
    "If an account needs verification, we've sent you a new link",
  );
}

export async function refresh(req: Request, res: Response): Promise<Response> {
  const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) {
    return sendError(res, "Authentication required", 401);
  }

  try {
    const payload = verifyRefreshToken(refreshToken);

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, payload.userId));

    // Mismatch means the presented token was already rotated (reuse) or
    // tampered with — revoke the session so the stale token cannot be
    // replayed against the dedicated refresh route either.
    if (!user || user.refreshTokenHash !== hashRefreshToken(refreshToken)) {
      if (user) {
        await db
          .update(usersTable)
          .set({ refreshTokenHash: null })
          .where(eq(usersTable.id, user.id));
      }
      return sendError(res, "Invalid session", 401);
    }

    const accessToken = signAccessToken({
      userId: user.id,
      email: user.email,
    });
    const newRefreshToken = signRefreshToken({ userId: user.id });

    // Rotate the refresh token here, in a single dedicated request, so
    // concurrent calls cannot race the DB write (the middleware no longer
    // rotates it).
    await db
      .update(usersTable)
      .set({ refreshTokenHash: hashRefreshToken(newRefreshToken) })
      .where(eq(usersTable.id, user.id));

    setAuthCookies(res, accessToken, newRefreshToken);

    return sendSuccess(res, toResponse(user), "Session refreshed successfully");
  } catch {
    return sendError(res, "Session expired", 401);
  }
}

export async function logout(req: Request, res: Response): Promise<Response> {
  const refreshToken = req.cookies?.refreshToken;

  if (refreshToken) {
    try {
      const payload = verifyRefreshToken(refreshToken);
      await db
        .update(usersTable)
        .set({ refreshTokenHash: null })
        .where(eq(usersTable.id, payload.userId));
    } catch {
      // token already invalid — just clear cookies
    }
  }

  clearAuthCookies(res);
  return sendSuccess(res, undefined, "Logged out successfully");
}

export async function profile(req: Request, res: Response): Promise<Response> {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.user!.id));

  if (!user) {
    return sendError(res, "User not found", 404);
  }

  return sendSuccess(res, toResponse(user), "User profile retrieved");
}

const MAX_AVATAR_BYTES = 3 * 1024 * 1024; // 3 MB decoded
const MIN_AVATAR_BYTES = 16; // reject tiny/empty payloads

function avatarConfiguredMessage(): string {
  return "Avatars are not configured on this server.";
}

export async function uploadAvatar(
  req: Request,
  res: Response,
): Promise<Response> {
  if (!isImageKitConfigured()) {
    return sendError(res, avatarConfiguredMessage(), 503);
  }

  const parsed = avatarUploadSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      "Invalid input",
      400,
      parsed.error.flatten().fieldErrors,
    );
  }

  // The schema caps the data-URL string; here we enforce the actual decoded
  // size so a highly compressed multi-MB payload can't slip through.
  const base64 = parsed.data.image.slice(parsed.data.image.indexOf(",") + 1);
  const byteLength = Buffer.byteLength(base64, "base64");
  if (byteLength > MAX_AVATAR_BYTES) {
    return sendError(res, "Image exceeds the 3 MB limit", 400);
  }
  if (byteLength < MIN_AVATAR_BYTES) {
    return sendError(res, "Image is too small", 400);
  }

  const userId = req.user!.id;
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  if (!user) {
    return sendError(res, "User not found", 404);
  }

  let uploaded: { url: string; fileId: string };
  try {
    uploaded = await uploadAvatarImage(parsed.data.image);
  } catch (error) {
    if (error instanceof AvatarNotConfiguredError) {
      return sendError(res, avatarConfiguredMessage(), 503);
    }
    console.error("Avatar upload failed:", error);
    return sendError(res, "Failed to upload avatar", 500);
  }

  const previousFileId = user.avatarFileId;

  try {
    await db
      .update(usersTable)
      .set({ avatarUrl: uploaded.url, avatarFileId: uploaded.fileId })
      .where(eq(usersTable.id, userId));
  } catch (error) {
    console.error("Avatar upload DB write failed:", error);
    await deleteAvatarImage(uploaded.fileId);
    return sendError(res, "Failed to save avatar", 500);
  }

  // Replacing an existing avatar — clean up the old file best-effort.
  if (previousFileId) {
    await deleteAvatarImage(previousFileId);
  }

  return sendSuccess(
    res,
    { avatarUrl: uploaded.url },
    "Avatar updated",
  );
}

export async function removeAvatar(
  req: Request,
  res: Response,
): Promise<Response> {
  const userId = req.user!.id;
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  if (!user) {
    return sendError(res, "User not found", 404);
  }

  const previousFileId = user.avatarFileId;

  await db
    .update(usersTable)
    .set({ avatarUrl: null, avatarFileId: null })
    .where(eq(usersTable.id, userId));

  if (previousFileId) {
    await deleteAvatarImage(previousFileId);
  }

  return sendSuccess(res, { avatarUrl: null }, "Avatar removed");
}

export async function updateProfile(
  req: Request,
  res: Response,
): Promise<Response> {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      "Invalid input",
      400,
      parsed.error.flatten().fieldErrors,
    );
  }

  const { name, email } = parsed.data;
  const userId = req.user!.id;

  const [current] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  if (!current) {
    return sendError(res, "User not found", 404);
  }

  const nextName = name ?? current.name;
  const nextEmail = email ?? current.email;

  // Pre-check uniqueness so a collision returns a clean 409 instead of leaking
  // a raw unique-violation error. The update below is still wrapped in
  // `isUniqueViolation` for the concurrent case.
  if (nextName !== current.name) {
    const [existingName] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.name, nextName));

    if (existingName) {
      return sendError(res, "That name or email is already in use", 409);
    }
  }

  if (nextEmail !== current.email) {
    const [existingEmail] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, nextEmail));

    if (existingEmail) {
      return sendError(res, "That name or email is already in use", 409);
    }
  }

  let updated: typeof usersTable.$inferSelect | undefined;
  try {
    [updated] = await db
      .update(usersTable)
      .set({ name: nextName, email: nextEmail })
      .where(eq(usersTable.id, userId))
      .returning();
  } catch (error) {
    if (isUniqueViolation(error)) {
      return sendError(res, "That name or email is already in use", 409);
    }
    throw error;
  }

  if (!updated) {
    return sendError(res, "Failed to update profile", 500);
  }

  // The access token carries the email, so reissue it when the email changes
  // to keep the JWT payload in sync with the stored profile.
  if (nextEmail !== current.email) {
    const accessToken = signAccessToken({
      userId: updated.id,
      email: updated.email,
    });
    setAccessCookie(res, accessToken);
  }

  // A changed address is unverified until the user confirms it. Mark it so
  // (reverting any previous verification) and email a fresh link. Failing to
  // deliver the email must not fail the profile update — the user can resend.
  if (nextEmail !== current.email) {
    await db
      .update(usersTable)
      .set({ emailVerified: false, emailVerifiedAt: null })
      .where(eq(usersTable.id, updated.id));

    const verificationToken = await createAuthToken(
      updated.id,
      "email_verification",
      EMAIL_VERIFICATION_TOKEN_TTL_MS,
    );
    await sendVerificationEmail(updated.email, verificationToken);
  }

  const [reloaded] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, updated.id));

  return sendSuccess(
    res,
    reloaded ? toResponse(reloaded) : toResponse(updated),
    nextEmail !== current.email
      ? "Profile updated. Please verify your new email address."
      : "Profile updated successfully",
  );
}

export async function changePassword(
  req: Request,
  res: Response,
): Promise<Response> {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      "Invalid input",
      400,
      parsed.error.flatten().fieldErrors,
    );
  }

  const { currentPassword, newPassword } = parsed.data;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.user!.id));

  if (!user) {
    return sendError(res, "User not found", 404);
  }

  const valid = await comparePassword(currentPassword, user.passwordHash);
  if (!valid) {
    return sendError(res, "Current password is incorrect", 401);
  }

  // Reject reusing the same password — a change must actually change something.
  const samePassword = await comparePassword(newPassword, user.passwordHash);
  if (samePassword) {
    return sendError(
      res,
      "New password must be different from the current password",
      400,
    );
  }

  const passwordHash = await hashPassword(newPassword);

  // Revoke every existing session (the model stores a single refresh-token
  // hash per user) so a password change invalidates any previously issued
  // refresh tokens, then clear the cookies on the current request. Outstanding
  // password-reset tokens are purged too — a changed password must invalidate
  // any reset links that were previously sent.
  await db
    .update(usersTable)
    .set({ passwordHash, refreshTokenHash: null })
    .where(eq(usersTable.id, user.id));

  await db
    .delete(authTokens)
    .where(
      and(
        eq(authTokens.userId, user.id),
        eq(authTokens.type, "password_reset"),
      ),
    );

  clearAuthCookies(res);

  return sendSuccess(res, undefined, "Password changed successfully");
}
