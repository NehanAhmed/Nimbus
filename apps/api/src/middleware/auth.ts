import type { Request, Response, NextFunction } from "express";
import type { WorkspaceRole } from "@nimbus/types/constants.js";
import { eq } from "drizzle-orm";
import {
  verifyAccessToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";
import { db } from "../db/index.js";
import { usersTable } from "../db/schema.js";
import { setAuthCookies } from "../utils/cookies.js";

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
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  try {
    const payload = verifyRefreshToken(refreshToken);

    const [user] = await db
      .select({
        id: usersTable.id,
        email: usersTable.email,
        refreshToken: usersTable.refreshToken,
      })
      .from(usersTable)
      .where(eq(usersTable.id, payload.userId));

    if (!user || user.refreshToken !== refreshToken) {
      res.status(401).json({ error: "Invalid session" });
      return;
    }

    const newAccessToken = signAccessToken({
      userId: user.id,
      email: user.email,
    });
    const newRefreshToken = signRefreshToken({
      userId: user.id,
      tokenVersion: 1,
    });

    await db
      .update(usersTable)
      .set({ refreshToken: newRefreshToken })
      .where(eq(usersTable.id, user.id));

    setAuthCookies(res, newAccessToken, newRefreshToken);

    req.user = { id: user.id, email: user.email };
    next();
  } catch {
    res.status(401).json({ error: "Session expired" });
  }
}
