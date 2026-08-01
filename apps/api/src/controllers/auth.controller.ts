import type { Request, Response } from "express";
import { eq } from "drizzle-orm";
import { registerSchema, loginSchema } from "@nimbus/types/schemas/auth.js";
import type { UserResponse } from "@nimbus/types/types/auth.js";
import { db } from "../db/index.js";
import { usersTable } from "../db/schema.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";
import { setAuthCookies, clearAuthCookies } from "../utils/cookies.js";
import { sendSuccess, sendError } from "../helpers/api.helper.js";
import { isUniqueViolation } from "../helpers/db.js";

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

  const [existing] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, email));

  if (existing) {
    return sendError(res, "Email already in use", 409);
  }

  const [existingName] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.name, name));

  if (existingName) {
    return sendError(res, "Username already in use", 409);
  }

  const passwordHash = await hashPassword(password);

  let user: typeof usersTable.$inferSelect | undefined;
  try {
    [user] = await db
      .insert(usersTable)
      .values({ email, name, passwordHash })
      .returning();
  } catch (error) {
    if (isUniqueViolation(error)) {
      const [byEmail] = await db
        .select({ id: usersTable.id })
        .from(usersTable)
        .where(eq(usersTable.email, email));
      return sendError(
        res,
        byEmail ? "Email already in use" : "Username already in use",
        409,
      );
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
    .set({ refreshToken: newRefreshToken })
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

  if (!user) {
    return sendError(res, "Invalid email or password", 401);
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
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
    .set({ refreshToken })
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

    if (!user || user.refreshToken !== refreshToken) {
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
      .set({ refreshToken: newRefreshToken })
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
        .set({ refreshToken: null })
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
