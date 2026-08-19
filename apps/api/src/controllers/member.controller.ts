import { Request, Response } from "express";
import { db } from "../db/index.js";
import { usersTable, workspaceMembers } from "../db/schema.js";
import { updateMemberRoleSchema } from "@nimbus/types/schemas/workspace.js";
import { and, eq } from "drizzle-orm";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";
import { outranks } from "../helpers/rbac.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { logWorkspaceAudit } from "../helpers/audit.helper.js";
import { uuidParam } from "../helpers/params.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";

export const listWorkspaceMembers = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;

  const members = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      avatarUrl: usersTable.avatarUrl,
      role: workspaceMembers.role,
      joinedAt: workspaceMembers.joinedAt,
    })
    .from(workspaceMembers)
    .innerJoin(usersTable, eq(workspaceMembers.userId, usersTable.id))
    .where(eq(workspaceMembers.workspaceId, workspaceId));

  sendSuccess(res, members, "Members retrieved successfully");
};

export const updateMemberRole = async (req: Request, res: Response) => {
  const parsed = updateMemberRoleSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { role } = parsed.data;
  const workspaceId = req.membership!.workspaceId;
  const userId = uuidParam(req.params.userId);

  if (!userId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const target = await getWorkspaceMembership(userId, workspaceId);

  if (!target) {
    sendError(res, "Member not found", 404, {});
    return;
  }

  if (target.role === "owner") {
    sendError(res, "Cannot change the owner's role", 403, {});
    return;
  }

  if (!outranks(req.membership!.role, target.role)) {
    sendError(
      res,
      "You do not have permission to change this member's role",
      403,
      {},
    );
    return;
  }

  // Granting the admin role grows the admin class, which only the owner
  // can undo — so only the owner may grant (or revoke) it.
  if (role === "admin" && req.membership!.role !== "owner") {
    sendError(res, "Only the owner can grant the admin role", 403, {});
    return;
  }

  const [targetUser] = await db
    .select({ name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  const [updated] = await db
    .update(workspaceMembers)
    .set({ role })
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, userId),
      ),
    )
    .returning();

  if (!updated) {
    sendError(res, "Failed to update member role", 500, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "member.roleChanged",
      data: updated,
    },
  });

  await logWorkspaceAudit({
    workspaceId,
    actorId: req.user!.id,
    action: "member_role_changed",
    meta: {
      userId,
      name: targetUser?.name ?? "Unknown",
      from: target.role,
      to: role,
    },
  });

  sendSuccess(res, updated, "Member role updated successfully", 200);
};

export const removeWorkspaceMember = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const actorId = req.user!.id;
  const userId = uuidParam(req.params.userId);

  if (!userId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const target = await getWorkspaceMembership(userId, workspaceId);

  if (!target) {
    sendError(res, "Member not found", 404, {});
    return;
  }

  if (userId === actorId) {
    sendError(res, "Cannot remove yourself", 403, {});
    return;
  }

  if (target.role === "owner") {
    sendError(res, "Cannot remove the owner", 403, {});
    return;
  }

  if (!outranks(req.membership!.role, target.role)) {
    sendError(res, "You do not have permission to remove this member", 403, {});
    return;
  }

  const [targetUser] = await db
    .select({ name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  const [deleted] = await db
    .delete(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.userId, userId),
      ),
    )
    .returning();

  if (!deleted) {
    sendError(res, "Member not found", 404, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "member.removed",
      data: deleted,
    },
  });

  await logWorkspaceAudit({
    workspaceId,
    actorId,
    action: "member_removed",
    meta: { userId, name: targetUser?.name ?? "Unknown" },
  });

  sendSuccess(res, deleted, "Member removed successfully", 200);
};
