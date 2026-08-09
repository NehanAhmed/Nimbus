import type { Request, Response } from "express";
import { eq } from "drizzle-orm";
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "@nimbus/types/schemas/auth.js";
import type { UserResponse } from "@nimbus/types/types/auth.js";
import { db } from "../db/index.js";
import { usersTable } from "../db/schema.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";
import { setAuthCookies, setAccessCookie, clearAuthCookies } from "../utils/cookies.js";
import { sendSuccess, sendError } from "../helpers/api.helper.js";
import { isUniqueViolation } from "../helpers/db.js";
import { hashRefreshToken } from "../utils/jwt.js";

// Compare against this placeholder hash when the email does not exist so the
// response time does not reveal whether an account is registered. Must use
// the same cost (BCRYPT_SALT_ROUNDS = 12) as real hashes, otherwise the two
// paths are still distinguishable by timing.
const DUMMY_PASSWORD_HASH =
  "$2b$12$7FDPJwQ2VqblOdaA5lyzkeUc88t/hyVQtIhv.AOelwDKuLgmxT3Oe";

function toResponse(user: typeof usersTable.$inferSelect): UserResponse {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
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

  const accessToken = signAccessToken({
    userId: user.id,
    email: user.email,
  });

  const newRefreshToken = signRefreshToken({
    userId: user.id,
  });

  await db
    .update(usersTable)
    .set({ refreshTokenHash: hashRefreshToken(newRefreshToken) })
    .where(eq(usersTable.id, user.id));

  setAuthCookies(res, accessToken, newRefreshToken);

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

  return sendSuccess(res, toResponse(updated), "Profile updated successfully");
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
    return sendError(res, "New password must be different from the current password", 400);
  }

  const passwordHash = await hashPassword(newPassword);

  // Revoke every existing session (the model stores a single refresh-token
  // hash per user) so a password change invalidates any previously issued
  // refresh tokens, then clear the cookies on the current request.
  await db
    .update(usersTable)
    .set({ passwordHash, refreshTokenHash: null })
    .where(eq(usersTable.id, user.id));

  clearAuthCookies(res);

  return sendSuccess(res, undefined, "Password changed successfully");
}
