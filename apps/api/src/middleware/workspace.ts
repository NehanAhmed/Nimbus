import type { NextFunction, Request, Response } from "express";
import type { WorkspaceRole } from "@nimbus/types/constants.js";
import { sendError } from "../helpers/api.helper.js";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";
import { hasRole } from "../helpers/rbac.js";
import { isUuid } from "../helpers/params.js";

export const requireWorkspaceRole = (minRole: WorkspaceRole) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const userId = req.user?.id;
    const workspaceId = isUuid(req.params.workspaceId)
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

    if (!hasRole(membership.role, minRole)) {
      sendError(
        res,
        "You do not have permission to perform this action",
        403,
        {},
      );
      return;
    }

    req.membership = { id: membership.id, workspaceId, role: membership.role };
    next();
  };
};
