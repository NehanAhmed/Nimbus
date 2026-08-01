import type { NextFunction, Request, Response } from "express";
import { sendError } from "../helpers/api.helper.js";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";

export const requireWorkspaceMember = (
  roles?: readonly ("owner" | "admin" | "member")[],
) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const userId = req.user?.id;
    const workspaceId =
      typeof req.params.workspaceId === "string"
        ? req.params.workspaceId
        : undefined;

    if (!userId || !workspaceId) {
      sendError(res, "Invalid request", 400, {});
      return;
    }

    const membership = await getWorkspaceMembership(userId, workspaceId);
    if (!membership) {
      sendError(res, "You are not a member of this workspace", 403, {});
      return;
    }

    if (roles && !roles.includes(membership.role)) {
      sendError(res, "You do not have permission to perform this action", 403, {});
      return;
    }

    req.membership = { id: membership.id, workspaceId, role: membership.role };
    next();
  };
};
