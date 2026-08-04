import { Request, Response } from "express";
import { db } from "../db/index.js";
import {
  activityLog,
  issueLabels,
  issues,
  labels,
  usersTable,
} from "../db/schema.js";
import {
  createIssueSchema,
  issueQuerySchema,
  updateIssueSchema,
} from "@nimbus/types/schemas/issue.js";
import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getWorkspaceIssue } from "../helpers/issue.helper.js";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";
import { hasRole } from "../helpers/rbac.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { uuidParam } from "../helpers/params.js";
import { logActivities, logActivity } from "../helpers/activity.helper.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";

const validateWorkspaceLabels = async (
  workspaceId: string,
  labelIds: string[],
): Promise<boolean> => {
  const uniqueLabelIds = [...new Set(labelIds)];
  if (uniqueLabelIds.length === 0) return true;

  const found = await db
    .select({ id: labels.id })
    .from(labels)
    .where(
      and(
        eq(labels.workspaceId, workspaceId),
        inArray(labels.id, uniqueLabelIds),
      ),
    );

  return found.length === uniqueLabelIds.length;
};

export const createIssue = async (req: Request, res: Response) => {
  const parsed = createIssueSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { title, description, status, priority, assigneeId, labelIds } =
    parsed.data;
  const workspaceId = req.membership!.workspaceId;
  const createdById = req.user!.id;

  if (assigneeId) {
    const assignee = await getWorkspaceMembership(assigneeId, workspaceId);
    if (!assignee) {
      sendError(res, "Assignee is not a member of this workspace", 400, {});
      return;
    }
  }

  const uniqueLabelIds = labelIds ? [...new Set(labelIds)] : [];
  if (
    uniqueLabelIds.length > 0 &&
    !(await validateWorkspaceLabels(workspaceId, uniqueLabelIds))
  ) {
    sendError(
      res,
      "One or more labels do not exist in this workspace",
      400,
      {},
    );
    return;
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
    if (uniqueLabelIds.length > 0) {
      await db.insert(issueLabels).values(
        uniqueLabelIds.map((labelId) => ({
          issueId: issue.id,
          labelId,
        })),
      );
    }
  } catch (error) {
    console.error("Failed to assign labels to issue:", error);
    await db.delete(issueLabels).where(eq(issueLabels.issueId, issue.id));
    await db.delete(activityLog).where(eq(activityLog.issueId, issue.id));
    await db.delete(issues).where(eq(issues.id, issue.id));
    sendError(res, "Failed to create issue", 500, {});
    return;
  }

  await logActivity(issue.id, createdById, "created");

  if (uniqueLabelIds.length > 0) {
    const labelRows = await db
      .select({ id: labels.id, name: labels.name })
      .from(labels)
      .where(inArray(labels.id, uniqueLabelIds));
    const nameById = new Map(labelRows.map((label) => [label.id, label.name]));

    await logActivities(
      uniqueLabelIds.map((labelId) => ({
        issueId: issue.id,
        userId: createdById,
        action: "label_added",
        meta: {
          labelId,
          labelName: nameById.get(labelId) ?? null,
        },
      })),
    );
  }

  if (assigneeId) {
    await logActivity(issue.id, createdById, "assigned", {
      from: null,
      to: assigneeId,
    });
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "issue.created",
      data: issue,
    },
  });

  sendSuccess(res, issue, "Issue created successfully", 201);
};

export const listIssues = async (req: Request, res: Response) => {
  const parsed = issueQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendError(res, "Invalid query parameters", 400, parsed.error.format());
    return;
  }

  const { status, priority, assigneeId, labelId, search, limit, offset } =
    parsed.data;
  const workspaceId = req.membership!.workspaceId;

  if (labelId) {
    const labelExists = await validateWorkspaceLabels(workspaceId, [labelId]);
    if (!labelExists) {
      sendError(res, "Label not found in this workspace", 400, {});
      return;
    }
  }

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
  if (labelId) {
    const labeledIssueIds = db
      .select({ issueId: issueLabels.issueId })
      .from(issueLabels)
      .where(eq(issueLabels.labelId, labelId));
    filters.push(inArray(issues.id, labeledIssueIds));
  }
  if (search) {
    const escaped = search.replace(/[\\%_]/g, (m) => `\\${m}`);
    filters.push(
      sql`(${issues.searchVector} @@ websearch_to_tsquery('english', ${search}) or (coalesce(${issues.title}, '') || ' ' || coalesce(${issues.description}, '')) ilike ${`%${escaped}%`})`,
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

  const labelsByIssue = new Map<
    string,
    { id: string; name: string; color: string }[]
  >();
  if (rows.length > 0) {
    const pageIds = rows.map((row) => row.id);
    const labelRows = await db
      .select({
        issueId: issueLabels.issueId,
        id: labels.id,
        name: labels.name,
        color: labels.color,
      })
      .from(issueLabels)
      .innerJoin(labels, eq(issueLabels.labelId, labels.id))
      .where(inArray(issueLabels.issueId, pageIds));

    for (const row of labelRows) {
      const current = labelsByIssue.get(row.issueId) ?? [];
      labelsByIssue.set(row.issueId, [
        ...current,
        { id: row.id, name: row.name, color: row.color },
      ]);
    }
  }

  const items = rows.map((issue) => ({
    ...issue,
    labels: labelsByIssue.get(issue.id) ?? [],
  }));

  sendSuccess(
    res,
    {
      items,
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

  const labelRows = await db
    .select({
      id: labels.id,
      name: labels.name,
      color: labels.color,
    })
    .from(issueLabels)
    .innerJoin(labels, eq(issueLabels.labelId, labels.id))
    .where(eq(issueLabels.issueId, issueId));

  sendSuccess(
    res,
    { ...issue, labels: labelRows },
    "Issue retrieved successfully",
  );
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

  const { title, description, status, priority, assigneeId, labelIds } =
    parsed.data;
  const userId = req.user!.id;

  if (assigneeId) {
    const assignee = await getWorkspaceMembership(assigneeId, workspaceId);
    if (!assignee) {
      sendError(res, "Assignee is not a member of this workspace", 400, {});
      return;
    }
  }

  const uniqueLabelIds = labelIds ? [...new Set(labelIds)] : [];
  if (
    labelIds !== undefined &&
    uniqueLabelIds.length > 0 &&
    !(await validateWorkspaceLabels(workspaceId, uniqueLabelIds))
  ) {
    sendError(
      res,
      "One or more labels do not exist in this workspace",
      400,
      {},
    );
    return;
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

  if (status !== undefined && status !== existing.status) {
    await logActivity(issueId, userId, "status_changed", {
      from: existing.status,
      to: status,
    });
  }
  if (assigneeId !== undefined && assigneeId !== existing.assigneeId) {
    if (existing.assigneeId && assigneeId === null) {
      await logActivity(issueId, userId, "unassigned", {
        from: existing.assigneeId,
        to: null,
      });
    } else {
      await logActivity(issueId, userId, "assigned", {
        from: existing.assigneeId,
        to: assigneeId,
      });
    }
  }
  if (
    (title !== undefined && title !== existing.title) ||
    (description !== undefined && description !== existing.description) ||
    (priority !== undefined && priority !== existing.priority)
  ) {
    await logActivity(issueId, userId, "updated", {
      title:
        title !== undefined ? { from: existing.title, to: title } : undefined,
      description:
        description !== undefined
          ? { from: existing.description, to: description }
          : undefined,
      priority:
        priority !== undefined
          ? { from: existing.priority, to: priority }
          : undefined,
    });
  }
  if (labelIds !== undefined) {
    const existingRows = await db
      .select({ labelId: issueLabels.labelId })
      .from(issueLabels)
      .where(eq(issueLabels.issueId, issueId));

    const existingIds = new Set(existingRows.map((row) => row.labelId));
    const desiredIds = new Set(uniqueLabelIds);
    const toRemove = existingRows
      .filter((row) => !desiredIds.has(row.labelId))
      .map((row) => row.labelId);
    const toAdd = uniqueLabelIds.filter((id) => !existingIds.has(id));

    // Insert new labels first so a failure leaves the original state intact;
    // if the removal then fails, compensate by removing the just-added rows.
    if (toAdd.length > 0) {
      try {
        await db
          .insert(issueLabels)
          .values(toAdd.map((labelId) => ({ issueId, labelId })));
      } catch (error) {
        await db
          .delete(issueLabels)
          .where(
            and(
              eq(issueLabels.issueId, issueId),
              inArray(issueLabels.labelId, toAdd),
            ),
          );
        throw error;
      }
    }

    if (toRemove.length > 0) {
      await db
        .delete(issueLabels)
        .where(
          and(
            eq(issueLabels.issueId, issueId),
            inArray(issueLabels.labelId, toRemove),
          ),
        );
    }

    if (toAdd.length > 0 || toRemove.length > 0) {
      const involvedIds = [...toAdd, ...toRemove];
      const labelNames = await db
        .select({ id: labels.id, name: labels.name })
        .from(labels)
        .where(inArray(labels.id, involvedIds));
      const nameById = new Map(
        labelNames.map((label) => [label.id, label.name]),
      );

      await logActivities([
        ...toAdd.map((labelId) => ({
          issueId,
          userId,
          action: "label_added" as const,
          meta: {
            labelId,
            labelName: nameById.get(labelId) ?? null,
          },
        })),
        ...toRemove.map((labelId) => ({
          issueId,
          userId,
          action: "label_removed" as const,
          meta: {
            labelId,
            labelName: nameById.get(labelId) ?? null,
          },
        })),
      ]);
    }
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "issue.updated",
      data: updated,
    },
  });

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

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "issue.deleted",
      data: deleted,
    },
  });

  sendSuccess(res, deleted, "Issue deleted successfully", 200);
};
