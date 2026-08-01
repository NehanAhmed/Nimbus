import { Request, Response } from "express";
import { db } from "../db/index.js";
import { activityLog, issueLabels, issues, usersTable } from "../db/schema.js";
import {
  createIssueSchema,
  issueQuerySchema,
  updateIssueSchema,
} from "@nimbus/types/schemas/issue.js";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getWorkspaceIssue } from "../helpers/issue.helper.js";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";
import { hasRole } from "../helpers/rbac.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { uuidParam } from "../helpers/params.js";

export const createIssue = async (req: Request, res: Response) => {
  const parsed = createIssueSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { title, description, status, priority, assigneeId } = parsed.data;
  const workspaceId = req.membership!.workspaceId;
  const createdById = req.user!.id;

  if (assigneeId) {
    const assignee = await getWorkspaceMembership(assigneeId, workspaceId);
    if (!assignee) {
      sendError(res, "Assignee is not a member of this workspace", 400, {});
      return;
    }
  }

  const [issue] = await db
    .insert(issues)
    .values({
      workspaceId,
      title,
      description: description ?? null,
      status,
      priority,
      assigneeId: assigneeId ?? null,
      createdById,
    })
    .returning();

  if (!issue) {
    sendError(res, "Failed to create issue", 500, {});
    return;
  }

  try {
    await db.insert(activityLog).values({
      issueId: issue.id,
      userId: createdById,
      action: "created",
      meta: {},
    });
  } catch (error) {
    console.error("Failed to log issue creation:", error);
  }

  sendSuccess(res, issue, "Issue created successfully", 201);
};

export const listIssues = async (req: Request, res: Response) => {
  const parsed = issueQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendError(res, "Invalid query parameters", 400, parsed.error.format());
    return;
  }

  const { status, priority, assigneeId, search, limit, offset } = parsed.data;
  const workspaceId = req.membership!.workspaceId;

  const filters = [eq(issues.workspaceId, workspaceId)];

  if (status) {
    filters.push(eq(issues.status, status));
  }
  if (priority) {
    filters.push(eq(issues.priority, priority));
  }
  if (assigneeId) {
    filters.push(eq(issues.assigneeId, assigneeId));
  }
  if (search) {
    const escaped = search.replace(/[\\%_]/g, (m) => `\\${m}`);
    filters.push(
      sql`(${issues.title} ilike ${`%${escaped}%`} or ${issues.description} ilike ${`%${escaped}%`})`,
    );
  }

  const [rows, totals] = await Promise.all([
    db
      .select()
      .from(issues)
      .where(and(...filters))
      .orderBy(desc(issues.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(issues)
      .where(and(...filters)),
  ]);

  sendSuccess(
    res,
    {
      items: rows,
      total: totals[0]?.total ?? 0,
      limit,
      offset,
    },
    "Issues retrieved successfully",
  );
};

export const getIssue = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueId = uuidParam(req.params.issueId);

  if (!issueId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const assignee = alias(usersTable, "assignee");
  const creator = alias(usersTable, "creator");

  const [issue] = await db
    .select({
      id: issues.id,
      title: issues.title,
      description: issues.description,
      status: issues.status,
      priority: issues.priority,
      workspaceId: issues.workspaceId,
      assigneeId: issues.assigneeId,
      createdById: issues.createdById,
      createdAt: issues.createdAt,
      updatedAt: issues.updatedAt,
      assignee: {
        id: assignee.id,
        name: assignee.name,
        email: assignee.email,
      },
      creator: {
        id: creator.id,
        name: creator.name,
        email: creator.email,
      },
    })
    .from(issues)
    .leftJoin(assignee, eq(issues.assigneeId, assignee.id))
    .leftJoin(creator, eq(issues.createdById, creator.id))
    .where(and(eq(issues.id, issueId), eq(issues.workspaceId, workspaceId)));

  if (!issue) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  sendSuccess(res, issue, "Issue retrieved successfully");
};

export const updateIssue = async (req: Request, res: Response) => {
  const parsed = updateIssueSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const workspaceId = req.membership!.workspaceId;
  const issueId = uuidParam(req.params.issueId);

  if (!issueId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getWorkspaceIssue(issueId, workspaceId);

  if (!existing) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const { title, description, status, priority, assigneeId } = parsed.data;
  const userId = req.user!.id;

  if (assigneeId) {
    const assignee = await getWorkspaceMembership(assigneeId, workspaceId);
    if (!assignee) {
      sendError(res, "Assignee is not a member of this workspace", 400, {});
      return;
    }
  }

  const updates: Partial<typeof issues.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (status !== undefined) updates.status = status;
  if (priority !== undefined) updates.priority = priority;
  if (assigneeId !== undefined) updates.assigneeId = assigneeId;

  const [updated] = await db
    .update(issues)
    .set(updates)
    .where(and(eq(issues.id, issueId), eq(issues.workspaceId, workspaceId)))
    .returning();

  if (!updated) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  try {
    if (status !== undefined && status !== existing.status) {
      await db.insert(activityLog).values({
        issueId,
        userId,
        action: "status_changed",
        meta: { from: existing.status, to: status },
      });
    }
    if (assigneeId !== undefined && assigneeId !== existing.assigneeId) {
      await db.insert(activityLog).values({
        issueId,
        userId,
        action: "assigned",
        meta: { from: existing.assigneeId, to: assigneeId },
      });
    }
    if (
      (title !== undefined && title !== existing.title) ||
      (description !== undefined && description !== existing.description) ||
      (priority !== undefined && priority !== existing.priority)
    ) {
      await db.insert(activityLog).values({
        issueId,
        userId,
        action: "updated",
        meta: {
          title:
            title !== undefined
              ? { from: existing.title, to: title }
              : undefined,
          description:
            description !== undefined
              ? { from: existing.description, to: description }
              : undefined,
          priority:
            priority !== undefined
              ? { from: existing.priority, to: priority }
              : undefined,
        },
      });
    }
  } catch (error) {
    console.error("Failed to log issue update:", error);
  }

  sendSuccess(res, updated, "Issue updated successfully", 200);
};

export const deleteIssue = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueId = uuidParam(req.params.issueId);

  if (!issueId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getWorkspaceIssue(issueId, workspaceId);

  if (!existing) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const isCreator = existing.createdById === req.user!.id;
  if (!isCreator && !hasRole(req.membership!.role, "admin")) {
    sendError(res, "You do not have permission to delete this issue", 403, {});
    return;
  }

  await db.delete(activityLog).where(eq(activityLog.issueId, issueId));
  await db.delete(issueLabels).where(eq(issueLabels.issueId, issueId));

  const [deleted] = await db
    .delete(issues)
    .where(eq(issues.id, issueId))
    .returning();

  if (!deleted) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  sendSuccess(res, deleted, "Issue deleted successfully", 200);
};
