import { Request, Response } from "express";
import { db } from "../db/index.js";
import {
  activityLog,
  issueComments,
  issueLabels,
  issueWatchers,
  issues,
  labels,
  notifications,
  sprints,
  workspaceCounters,
  workspaceInvites,
  workspaceMembers,
  workspaces,
} from "../db/schema.js";
import {
  joinWorkspaceSchema,
  workspaceSchema,
} from "@nimbus/types/schemas/workspace.js";
import { and, count, eq, inArray, ne } from "drizzle-orm";
import { resolveUniqueSlug } from "../utils/workspace.js";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { logWorkspaceAudit } from "../helpers/audit.helper.js";
import { isUniqueViolation } from "../helpers/db.js";
import bcrypt from "bcrypt";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";

export const listMyWorkspaces = async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const memberships = await db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      slug: workspaces.slug,
      role: workspaceMembers.role,
      joinedAt: workspaceMembers.joinedAt,
    })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(eq(workspaceMembers.userId, userId));

  sendSuccess(res, memberships, "Workspaces retrieved successfully");
};

export const createWorkspace = async (req: Request, res: Response) => {
  const parsed = workspaceSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { name } = parsed.data;
  const userId = req.user!.id;

  const [existing] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.name, name));

  if (existing) {
    sendError(res, "Workspace name already in use", 409, {});
    return;
  }

  const slug = await resolveUniqueSlug(name);

  let workspace: typeof workspaces.$inferSelect | undefined;
  try {
    [workspace] = await db
      .insert(workspaces)
      .values({ name, slug })
      .returning();
  } catch (error) {
    if (isUniqueViolation(error)) {
      sendError(res, "Workspace name already in use", 409, {});
      return;
    }
    throw error;
  }

  if (!workspace) {
    sendError(res, "Failed to create workspace", 500, {});
    return;
  }

  try {
    await db.insert(workspaceMembers).values({
      workspaceId: workspace.id,
      userId,
      role: "owner",
    });
  } catch {
    await db.delete(workspaces).where(eq(workspaces.id, workspace.id));
    sendError(res, "Failed to create workspace", 500, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId: workspace.id,
    targetUserId: userId,
    event: {
      type: "workspace.created",
      data: workspace,
    },
  });

  await logWorkspaceAudit({
    workspaceId: workspace.id,
    actorId: userId,
    action: "workspace_created",
  });

  sendSuccess(res, workspace, "Workspace created successfully", 201);
};

export const updateWorkspaceName = async (req: Request, res: Response) => {
  const parsed = workspaceSchema.safeParse(req.body);

  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { name } = parsed.data;
  const workspaceId = req.membership!.workspaceId;

  const [current] = await db
    .select({ name: workspaces.name })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId));

  if (!current) {
    sendError(res, "Workspace not found", 404, {});
    return;
  }

  const [existing] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(and(eq(workspaces.name, name), ne(workspaces.id, workspaceId)));

  if (existing) {
    sendError(res, "Workspace name already in use", 409, {});
    return;
  }

  const slug = await resolveUniqueSlug(name, workspaceId);

  let updatedWorkspace: typeof workspaces.$inferSelect | undefined;
  try {
    [updatedWorkspace] = await db
      .update(workspaces)
      .set({ name, slug })
      .where(eq(workspaces.id, workspaceId))
      .returning();
  } catch (error) {
    if (isUniqueViolation(error)) {
      sendError(res, "Workspace name already in use", 409, {});
      return;
    }
    throw error;
  }

  if (!updatedWorkspace) {
    sendError(res, "Failed to update workspace", 500, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "workspace.updated",
      data: updatedWorkspace,
    },
  });

  await logWorkspaceAudit({
    workspaceId,
    actorId: req.user!.id,
    action: "workspace_renamed",
    meta: { from: current.name, to: updatedWorkspace.name },
  });

  sendSuccess(res, updatedWorkspace, "Workspace updated successfully", 200);
};

export const joinWorkspace = async (req: Request, res: Response) => {
  const parsed = joinWorkspaceSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { inviteId, token } = parsed.data;
  const userId = req.user!.id;

  const [invite] = await db
    .select()
    .from(workspaceInvites)
    .where(eq(workspaceInvites.id, inviteId));

  if (!invite) {
    sendError(res, "Invite not found", 404, {});
    return;
  }

  const valid = await bcrypt.compare(token, invite.tokenHash);
  if (!valid) {
    sendError(res, "Invalid invite code", 401, {});
    return;
  }

  if (invite.expiresAt < new Date()) {
    sendError(res, "Invite has expired", 410, {});
    return;
  }

  const existingMember = await getWorkspaceMembership(
    userId,
    invite.workspaceId,
  );

  if (existingMember) {
    sendError(res, "Already a member of this workspace", 409, {});
    return;
  }

  const [member] = await db
    .insert(workspaceMembers)
    .values({
      workspaceId: invite.workspaceId,
      userId,
      role: invite.role,
    })
    .returning();

  if (!member) {
    sendError(res, "Failed to join workspace", 500, {});
    return;
  }

  // Invites are single-use: consuming one grants membership and revokes the
  // link immediately, so a leaked invite cannot keep admitting new members
  // until it expires. The neon-http driver has no transactions, so if this
  // delete fails we compensate by removing the membership we just created.
  try {
    await db
      .delete(workspaceInvites)
      .where(eq(workspaceInvites.id, invite.id));
  } catch (error) {
    await db.delete(workspaceMembers).where(eq(workspaceMembers.id, member.id));
    console.error("Failed to consume invite:", error);
    sendError(res, "Failed to join workspace", 500, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId: invite.workspaceId,
    event: {
      type: "member.added",
      data: member,
    },
  });

  await logWorkspaceAudit({
    workspaceId: invite.workspaceId,
    actorId: userId,
    action: "member_joined",
  });

  sendSuccess(res, member, "Joined workspace successfully", 201);
};

export const getWorkspace = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;

  const [workspace] = await db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      slug: workspaces.slug,
      createdAt: workspaces.createdAt,
    })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId));

  if (!workspace) {
    sendError(res, "Workspace not found", 404, {});
    return;
  }

  const [row] = await db
    .select({ memberCount: count() })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.workspaceId, workspaceId));

  sendSuccess(
    res,
    { ...workspace, memberCount: row?.memberCount ?? 0, role: req.membership!.role },
    "Workspace retrieved successfully",
  );
};

export const deleteWorkspace = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;

  const [existing] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId));

  if (!existing) {
    sendError(res, "Workspace not found", 404, {});
    return;
  }

  // No transactions on the neon-http driver: the cascade below runs as
  // sequential deletes. If a step fails, report it explicitly instead of
  // falling through silently — re-running the delete retries the remaining
  // rows and is idempotent.
  try {
    const issueIds = db
      .select({ id: issues.id })
      .from(issues)
      .where(eq(issues.workspaceId, workspaceId));

    await db.delete(issueLabels).where(inArray(issueLabels.issueId, issueIds));
    await db.delete(activityLog).where(inArray(activityLog.issueId, issueIds));
    // Avoid FK violations on `issue_comments` — the column has no ON DELETE
    // CASCADE, so comment rows must be removed before their issues.
    await db.delete(issueComments).where(inArray(issueComments.issueId, issueIds));
    // Notifications and watchers reference issue ids too, so they must be
    // removed before their issues (FKs have no CASCADE).
    await db
      .delete(notifications)
      .where(eq(notifications.workspaceId, workspaceId));
    await db.delete(issueWatchers).where(inArray(issueWatchers.issueId, issueIds));
    await db.delete(issues).where(eq(issues.workspaceId, workspaceId));
    // `workspace_counters` and `sprints` FK to workspaces with no ON DELETE
    // CASCADE, so they must be removed before the workspace row (issue_links,
    // saved_views, issue_templates, and workspace_audit_log do cascade and are
    // removed implicitly). Deleting sprints cascades sprint_issues.
    await db
      .delete(workspaceCounters)
      .where(eq(workspaceCounters.workspaceId, workspaceId));
    await db.delete(sprints).where(eq(sprints.workspaceId, workspaceId));
    await db.delete(labels).where(eq(labels.workspaceId, workspaceId));
    await db
      .delete(workspaceInvites)
      .where(eq(workspaceInvites.workspaceId, workspaceId));
    await db
      .delete(workspaceMembers)
      .where(eq(workspaceMembers.workspaceId, workspaceId));

    await db.delete(workspaces).where(eq(workspaces.id, workspaceId));
  } catch (error) {
    console.error("Failed to delete workspace:", error);
    sendError(res, "Failed to delete workspace", 500, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "workspace.deleted",
      data: existing,
    },
  });

  sendSuccess(res, existing, "Workspace deleted successfully", 200);
};
