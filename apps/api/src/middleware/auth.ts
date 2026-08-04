import type { Request, Response, NextFunction } from "express";
import type { WorkspaceRole } from "@nimbus/types/constants.js";
import { eq } from "drizzle-orm";
import {
  verifyAccessToken,
  signAccessToken,
  verifyRefreshToken,
  hashRefreshToken,
} from "../utils/jwt.js";
import { db } from "../db/index.js";
import { usersTable } from "../db/schema.js";
import { setAccessCookie } from "../utils/cookies.js";
import { sendError } from "../helpers/api.helper.js";

/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
      };
      membership?: {
        id: string;
        workspaceId: string;
        role: WorkspaceRole;
      };
    }
  }
}
/* eslint-enable @typescript-eslint/no-namespace */

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const accessToken = req.cookies?.accessToken;

  if (accessToken) {
    try {
      const payload = verifyAccessToken(accessToken);
      req.user = { id: payload.userId, email: payload.email };
      next();
      return;
    } catch {
      // expired — try refresh
    }
  }

  const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) {
    sendError(res, "Authentication required", 401, {});
    return;
  }

  try {
    const payload = verifyRefreshToken(refreshToken);

    const [user] = await db
      .select({
        id: usersTable.id,
        email: usersTable.email,
        refreshTokenHash: usersTable.refreshTokenHash,
      })
      .from(usersTable)
      .where(eq(usersTable.id, payload.userId));

    if (!user || user.refreshTokenHash !== hashRefreshToken(refreshToken)) {
      sendError(res, "Invalid session", 401, {});
      return;
    }

    // Issue a fresh access token only. The refresh token is NOT rotated here:
    // parallel requests sharing one refresh cookie would race the DB write and
    // fail with 401. Rotation happens in the dedicated POST /auth/refresh route.
    const newAccessToken = signAccessToken({
      userId: user.id,
      email: user.email,
    });

    setAccessCookie(res, newAccessToken);

    req.user = { id: user.id, email: user.email };
    next();
  } catch {
    sendError(res, "Session expired", 401, {});
  }
}
