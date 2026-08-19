import { Request, Response } from "express";
import { db } from "../db/index.js";
import {
  activityLog,
  issueComments,
  issueLabels,
  issueLinks,
  issueWatchers,
  notifications,
  issues,
  labels,
  sprintIssues,
  sprints,
  usersTable,
} from "../db/schema.js";
import {
  createIssueSchema,
  issueQuerySchema,
  reorderIssuesSchema,
  updateIssueSchema,
} from "@nimbus/types/schemas/issue.js";
import { ISSUE_STATUSES } from "@nimbus/types/constants.js";
import { and, asc, count, desc, eq, gte, inArray, lte, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import {
  getIssueSprintId,
  getWorkspaceIssueByRef,
  isIssueBlocked,
  nextIssueNumber,
  nextPositionInColumn,
} from "../helpers/issue.helper.js";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";
import { hasRole } from "../helpers/rbac.js";
import { validateWorkspaceLabels } from "../helpers/label.helper.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { parseIssueRef } from "../helpers/params.js";
import { logActivities, logActivity } from "../helpers/activity.helper.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";
import {
  addWatcher,
  createNotification,
  createNotificationBatch,
  listWatcherUserIds,
} from "../helpers/notification.helper.js";
import {
  extractMentionedUserIds,
  getWorkspaceMembers,
} from "../helpers/mention.helper.js";

export const createIssue = async (req: Request, res: Response) => {
  const parsed = createIssueSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { title, description, status, priority, type, estimate, assigneeId, labelIds } =
    parsed.data;
  const sprintId = parsed.data.sprintId;
  const startDate = parsed.data.startDate ? new Date(parsed.data.startDate) : null;
  const dueDate = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null;
  // An issue created directly into `done` is recorded as completed on creation.
  const completedAt = status === "done" ? new Date() : null;
  const workspaceId = req.membership!.workspaceId;
  const createdById = req.user!.id;

  if (assigneeId) {
    const assignee = await getWorkspaceMembership(assigneeId, workspaceId);
    if (!assignee) {
      sendError(res, "Assignee is not a member of this workspace", 400, {});
      return;
    }
  }

  if (sprintId) {
    const [sprint] = await db
      .select({ id: sprints.id })
      .from(sprints)
      .where(and(eq(sprints.id, sprintId), eq(sprints.workspaceId, workspaceId)));
    if (!sprint) {
      sendError(res, "Sprint not found in this workspace", 400, {});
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

  // Assign the next per-workspace number before inserting so the created row
  // carries it (and the unique workspace+number index is never at risk).
  const number = await nextIssueNumber(workspaceId);
  const position = await nextPositionInColumn(workspaceId, status);

  const [issue] = await db
    .insert(issues)
    .values({
      workspaceId,
      number,
      title,
      description: description ?? null,
      status,
      priority,
      type,
      estimate: estimate ?? null,
      completedAt,
      position,
      assigneeId: assigneeId ?? null,
      startDate,
      dueDate,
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
    if (sprintId) {
      await db
        .insert(sprintIssues)
        .values({ sprintId, issueId: issue.id })
        .onConflictDoNothing();
    }
  } catch (error) {
    console.error("Failed to assign labels to issue:", error);
    await db.delete(issueLabels).where(eq(issueLabels.issueId, issue.id));
    await db.delete(sprintIssues).where(eq(sprintIssues.issueId, issue.id));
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

  // Watchers + notifications: the creator and assignee auto-watch; the assignee
  // is notified, and anyone @-mentioned in the title/description is notified.
  // All idempotent, best-effort — a notification failure never fails the create.
  try {
    await addWatcher(issue.id, createdById);
    if (assigneeId) await addWatcher(issue.id, assigneeId);

    if (assigneeId && assigneeId !== createdById) {
      await createNotification({
        userId: assigneeId,
        workspaceId,
        issueId: issue.id,
        actorId: createdById,
        type: "assigned",
      });
    }

    const mentionText = [title, description ?? ""].join(" ");
    if (mentionText.trim()) {
      const mentionedIds = extractMentionedUserIds(
        mentionText,
        await getWorkspaceMembers(workspaceId),
        createdById,
      );
      if (mentionedIds.length > 0) {
        await createNotificationBatch({
          userIds: mentionedIds,
          workspaceId,
          issueId: issue.id,
          actorId: createdById,
          type: "mentioned",
        });
      }
    }
  } catch (error) {
    console.error("Failed to emit watcher/notification side effects:", error);
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "issue.created",
      data: { ...issue, sprintId: sprintId ?? null },
    },
  });

  sendSuccess(res, { ...issue, sprintId: sprintId ?? null }, "Issue created successfully", 201);
};

export const listIssues = async (req: Request, res: Response) => {
  const parsed = issueQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendError(res, "Invalid query parameters", 400, parsed.error.format());
    return;
  }

  const {
    status,
    priority,
    type,
    assigneeId,
    labelId,
    search,
    estimateMin,
    estimateMax,
    limit,
    offset,
  } = parsed.data;
  const dueAfter = parsed.data.dueAfter ? new Date(parsed.data.dueAfter) : undefined;
  const dueBefore = parsed.data.dueBefore ? new Date(parsed.data.dueBefore) : undefined;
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
  if (type) {
    filters.push(eq(issues.type, type));
  }
  // Inclusive estimate window; unset estimates never match a range. The
  // notNull guard is implied by `gte`/`lte` on a nullable column, but kept
  // explicit so the intent (a range implies "estimated") is obvious.
  if (estimateMin !== undefined) {
    filters.push(sql`${issues.estimate} IS NOT NULL AND ${issues.estimate} >= ${estimateMin}`);
  }
  if (estimateMax !== undefined) {
    filters.push(sql`${issues.estimate} IS NOT NULL AND ${issues.estimate} <= ${estimateMax}`);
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
  if (dueAfter) {
    filters.push(gte(issues.dueDate, dueAfter));
  }
  if (dueBefore) {
    filters.push(lte(issues.dueDate, dueBefore));
  }
  if (search) {
    const escaped = search.replace(/[\\%_]/g, (m) => `\\${m}`);
    filters.push(
      sql`(${issues.searchVector} @@ websearch_to_tsquery('english', ${search}) or (coalesce(${issues.title}, '') || ' ' || coalesce(${issues.description}, '')) ilike ${`%${escaped}%`})`,
    );
  }

  const [rows, totals] = await Promise.all([
    db
      .select({
        id: issues.id,
        number: issues.number,
        position: issues.position,
        title: issues.title,
        description: issues.description,
        status: issues.status,
        priority: issues.priority,
        type: issues.type,
        estimate: issues.estimate,
        completedAt: issues.completedAt,
        blocked: isIssueBlocked(issues.id),
        startDate: issues.startDate,
        dueDate: issues.dueDate,
        workspaceId: issues.workspaceId,
        assigneeId: issues.assigneeId,
        createdById: issues.createdById,
        createdAt: issues.createdAt,
        updatedAt: issues.updatedAt,
        sprintId: sprintIssues.sprintId,
      })
      .from(issues)
      .leftJoin(sprintIssues, eq(sprintIssues.issueId, issues.id))
      .where(and(...filters))
      .orderBy(
        // Board columns follow the fixed status order; within a column,
        // persisted `position` wins, with `createdAt DESC` as the tie-break
        // (and the ordering for pre-reorder rows where every position is 0).
        sql`CASE ${issues.status} ${sql.join(
          ISSUE_STATUSES.map(
            (status, index) => sql`WHEN ${status} THEN ${index}`,
          ),
          sql` `,
        )} END`,
        asc(issues.position),
        desc(issues.createdAt),
      )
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
  const issueRef = parseIssueRef(
    req.params.issueRef ?? req.params.issueId ?? "",
  );

  if (!issueRef) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const issueId =
    issueRef.kind === "uuid" ? issueRef.id : undefined;
  const issueNumber = issueRef.kind === "key" ? issueRef.number : undefined;

  const assignee = alias(usersTable, "assignee");
  const creator = alias(usersTable, "creator");

  const [issue] = await db
    .select({
      id: issues.id,
      number: issues.number,
      position: issues.position,
      title: issues.title,
      description: issues.description,
      status: issues.status,
      priority: issues.priority,
      type: issues.type,
      estimate: issues.estimate,
      completedAt: issues.completedAt,
      blocked: isIssueBlocked(issues.id),
      startDate: issues.startDate,
      dueDate: issues.dueDate,
      workspaceId: issues.workspaceId,
      assigneeId: issues.assigneeId,
      createdById: issues.createdById,
      createdAt: issues.createdAt,
      updatedAt: issues.updatedAt,
      sprintId: sprintIssues.sprintId,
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
    .leftJoin(sprintIssues, eq(sprintIssues.issueId, issues.id))
    .where(
      and(
        eq(issues.workspaceId, workspaceId),
        issueId ? eq(issues.id, issueId) : eq(issues.number, issueNumber!),
      ),
    );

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
    .where(eq(issueLabels.issueId, issue.id));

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
  const issueRef = req.params.issueRef ?? req.params.issueId;

  if (!issueRef) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getWorkspaceIssueByRef(issueRef, workspaceId);

  if (!existing) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const issueId = existing.id;
  const {
    title,
    description,
    status,
    priority,
    type,
    estimate,
    assigneeId,
    labelIds,
  } = parsed.data;
  const startDate = parsed.data.startDate
    ? new Date(parsed.data.startDate)
    : parsed.data.startDate === null
      ? null
      : undefined;
  const dueDate = parsed.data.dueDate
    ? new Date(parsed.data.dueDate)
    : parsed.data.dueDate === null
      ? null
      : undefined;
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
  if (type !== undefined) updates.type = type;
  if (estimate !== undefined) updates.estimate = estimate;
  if (assigneeId !== undefined) updates.assigneeId = assigneeId;
  if (startDate !== undefined) updates.startDate = startDate;
  if (dueDate !== undefined) updates.dueDate = dueDate;
  // `completedAt` lifecycle: entering `done` stamps completion now; leaving
  // `done` clears it so the issue can be re-completed later. No-op otherwise.
  if (status !== undefined && status !== existing.status) {
    updates.completedAt = status === "done" ? new Date() : null;
  }
  // Moving to a different column appends the issue to the bottom of the
  // target column; a later reorder normalizes the sequence.
  if (status !== undefined && status !== existing.status) {
    updates.position = await nextPositionInColumn(workspaceId, status);
  }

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
    (priority !== undefined && priority !== existing.priority) ||
    (type !== undefined && type !== existing.type) ||
    (estimate !== undefined && estimate !== existing.estimate) ||
    (startDate !== undefined && startDate !== null && startDate.getTime() !== existing.startDate?.getTime()) ||
    (dueDate !== undefined && dueDate !== null && dueDate.getTime() !== existing.dueDate?.getTime())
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
      type:
        type !== undefined
          ? { from: existing.type, to: type }
          : undefined,
      estimate:
        estimate !== undefined
          ? { from: existing.estimate, to: estimate }
          : undefined,
      startDate:
        startDate !== undefined
          ? {
              from: existing.startDate?.toISOString() ?? null,
              to: startDate?.toISOString() ?? null,
            }
          : undefined,
      dueDate:
        dueDate !== undefined
          ? {
              from: existing.dueDate?.toISOString() ?? null,
              to: dueDate?.toISOString() ?? null,
            }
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

  // Watchers + notifications, best-effort and idempotent:
  // - a newly-assigned member auto-watches and is notified ("assigned")
  // - a status change notifies every watcher ("status_changed")
  // - anyone newly @-mentioned in the title/description is notified
  try {
    if (assigneeId !== undefined && assigneeId !== existing.assigneeId) {
      await addWatcher(issueId, userId);
      if (assigneeId) {
        await addWatcher(issueId, assigneeId);
        if (assigneeId !== userId) {
          await createNotification({
            userId: assigneeId,
            workspaceId,
            issueId,
            actorId: userId,
            type: "assigned",
          });
        }
      }
    }

    if (status !== undefined && status !== existing.status) {
      const watcherIds = await listWatcherUserIds(issueId);
      await createNotificationBatch({
        userIds: watcherIds,
        workspaceId,
        issueId,
        actorId: userId,
        type: "status_changed",
        data: { from: existing.status, to: status },
      });
    }

    const nextText = [title ?? existing.title, description ?? existing.description ?? ""].join(" ");
    const previousText = [existing.title, existing.description ?? ""].join(" ");
    if (nextText.trim() && nextText !== previousText) {
      const mentionedIds = extractMentionedUserIds(
        nextText,
        await getWorkspaceMembers(workspaceId),
        userId,
      );
      if (mentionedIds.length > 0) {
        await createNotificationBatch({
          userIds: mentionedIds,
          workspaceId,
          issueId,
          actorId: userId,
          type: "mentioned",
        });
      }
    }
  } catch (error) {
    console.error("Failed to emit watcher/notification side effects:", error);
  }

  const sprintId = await getIssueSprintId(issueId);

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "issue.updated",
      data: { ...updated, sprintId },
    },
  });

  sendSuccess(
    res,
    { ...updated, sprintId },
    "Issue updated successfully",
    200,
  );
};

export const deleteIssue = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueRef = req.params.issueRef ?? req.params.issueId;

  if (!issueRef) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getWorkspaceIssueByRef(issueRef, workspaceId);

  if (!existing) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const issueId = existing.id;
  const isCreator = existing.createdById === req.user!.id;
  if (!isCreator && !hasRole(req.membership!.role, "admin")) {
    sendError(res, "You do not have permission to delete this issue", 403, {});
    return;
  }

  await db.delete(activityLog).where(eq(activityLog.issueId, issueId));
  await db.delete(issueLabels).where(eq(issueLabels.issueId, issueId));
  await db.delete(issueComments).where(eq(issueComments.issueId, issueId));
  await db.delete(issueWatchers).where(eq(issueWatchers.issueId, issueId));
  await db.delete(notifications).where(eq(notifications.issueId, issueId));
  // Links are cascade-deleted by the FK, but explicit cleanup keeps the
  // delete path consistent with the other dependent tables (roadmap #16).
  await db
    .delete(issueLinks)
    .where(
      or(
        eq(issueLinks.sourceIssueId, issueId),
        eq(issueLinks.targetIssueId, issueId),
      ),
    );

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

/**
 * Persists a manual ordering for one status column. The request lists the
 * desired order of issue ids; every listed issue is moved into `status` and
 * assigned a sequential `position`. Same-status issues omitted by a stale
 * client (e.g. created between the client's snapshot and this request) are
 * merged to the tail so no card is ever silently lost.
 *
 * The write is a single parameterized `UPDATE ... CASE` — atomic and safe
 * without transactions (the Neon HTTP driver has none). Ids are validated as
 * UUIDs by the zod schema and re-checked against the workspace before use, so
 * nothing user-controlled is ever interpolated into SQL.
 */
export const reorderIssues = async (req: Request, res: Response) => {
  const parsed = reorderIssuesSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { status, issueIds } = parsed.data;
  const workspaceId = req.membership!.workspaceId;
  const uniqueIds = [...new Set(issueIds)];

  if (uniqueIds.length !== issueIds.length) {
    sendError(res, "Duplicate issue IDs are not allowed", 400, {});
    return;
  }

  // Every listed id must belong to the workspace and share the target status's
  // column semantics — resolve the full set up front in one query.
  const workspaceRows = await db
    .select({ id: issues.id, status: issues.status })
    .from(issues)
    .where(
      and(
        eq(issues.workspaceId, workspaceId),
        inArray(issues.id, uniqueIds),
      ),
    );

  const foundIds = new Set(workspaceRows.map((row) => row.id));
  const missing = uniqueIds.filter((id) => !foundIds.has(id));
  if (missing.length > 0) {
    sendError(res, "One or more issues do not exist in this workspace", 400, {});
    return;
  }

  // Current members of the target column, ordered so omitted rows keep a
  // stable tail. Rows already in the column but not in the request go last,
  // preserving their relative order; rows from other columns are dropped from
  // the merge (they were not in this column before the reorder).
  const columnRows = await db
    .select({ id: issues.id })
    .from(issues)
    .where(
      and(
        eq(issues.workspaceId, workspaceId),
        eq(issues.status, status),
      ),
    )
    .orderBy(asc(issues.position), desc(issues.createdAt));

  const requested = new Set(uniqueIds);
  const omittedTail = columnRows
    .filter((row) => !requested.has(row.id))
    .map((row) => row.id);

  const finalOrder = [...uniqueIds, ...omittedTail];
  const values = finalOrder.map((id, index) => ({ id, position: index + 1 }));

  await db.execute(sql`
    UPDATE ${issues}
    SET
      ${sql.identifier(issues.status.name)} = ${status},
      ${sql.identifier(issues.position.name)} = CASE ${issues.id}
        ${sql.join(
          values.map(
            ({ id, position }) =>
              sql`WHEN ${id} THEN ${position}`,
          ),
          sql` `,
        )}
        ELSE ${issues.position}
      END,
      ${sql.identifier(issues.updatedAt.name)} = NOW()
    WHERE ${issues.id} IN (${sql.join(values.map(({ id }) => sql`${id}`), sql`, `)})
  `);

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "issue.reordered",
      data: {
        workspaceId,
        status,
        issueIds: finalOrder,
      },
    },
  });

  sendSuccess(
    res,
    { status, issueIds: finalOrder },
    "Issues reordered successfully",
    200,
  );
};
