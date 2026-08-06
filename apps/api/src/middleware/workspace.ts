import type { NextFunction, Request, Response } from "express";
import type { WorkspaceRole } from "@nimbus/types/constants.js";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { workspaces } from "../db/schema.js";
import { sendError } from "../helpers/api.helper.js";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";
import { hasRole } from "../helpers/rbac.js";
import { isUuid } from "../helpers/params.js";

/**
 * Resolves the `:workspaceId` route param to a workspace UUID, accepting
 * either the UUID itself or the workspace's unique slug (slugs are kebab-case
 * and can never match the UUID format, so the check is unambiguous).
 */
const resolveWorkspaceId = async (
  value: string,
): Promise<string | undefined> => {
  if (isUuid(value)) return value;

  const [workspace] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.slug, value));

  return workspace?.id;
};

export const requireWorkspaceRole = (minRole: WorkspaceRole) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const userId = req.user?.id;
    const rawWorkspaceId = req.params.workspaceId;

    if (!userId || typeof rawWorkspaceId !== "string" || !rawWorkspaceId) {
      sendError(res, "Invalid request", 400, {});
      return;
    }

    const workspaceId = await resolveWorkspaceId(rawWorkspaceId);
    if (!workspaceId) {
      sendError(res, "Workspace not found", 404, {});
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
