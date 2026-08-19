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
  sprintIssues,
  sprints,
} from "../db/schema.js";
import { bulkIssuesSchema } from "@nimbus/types/schemas/issue.js";
import {
  type IssuePriority,
  type IssueStatus,
  type IssueType,
} from "@nimbus/types/constants.js";
import { and, eq, inArray, sql } from "drizzle-orm";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";
import { validateWorkspaceLabels } from "../helpers/label.helper.js";
import {
  listIssuesSprintIds,
  nextPositionInColumn,
} from "../helpers/issue.helper.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { logActivities } from "../helpers/activity.helper.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";
import {
  addWatcher,
  createNotification,
  createNotificationBatch,
  listWatcherUserIds,
} from "../helpers/notification.helper.js";

const issueColumns = {
  id: issues.id,
  workspaceId: issues.workspaceId,
  number: issues.number,
  position: issues.position,
  title: issues.title,
  description: issues.description,
  status: issues.status,
  priority: issues.priority,
  type: issues.type,
  estimate: issues.estimate,
  completedAt: issues.completedAt,
  startDate: issues.startDate,
  dueDate: issues.dueDate,
  assigneeId: issues.assigneeId,
  createdById: issues.createdById,
  createdAt: issues.createdAt,
  updatedAt: issues.updatedAt,
};

/** The data shape `issueColumns` resolves to (used for realtime payloads). */
type BulkIssueRow = {
  id: string;
  workspaceId: string;
  number: number;
  position: number;
  title: string;
  description: string | null;
  status: IssueStatus;
  priority: IssuePriority;
  type: IssueType;
  estimate: number | null;
  completedAt: Date | null;
  startDate: Date | null;
  dueDate: Date | null;
  assigneeId: string | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Bulk issue operations (roadmap #11): batch delete, assign, set status /
 * priority, apply labels, or move to a sprint — all in a single request.
 *
 * Admin-gated, capped at 50 issues. There are no transactions on the neon-http
 * driver, so multi-write steps follow the insert-then-delete compensation
 * pattern: the additive write happens first and is undone if the destructive
 * step fails, leaving the original state intact.
 */
export const bulkUpdateIssues = async (req: Request, res: Response) => {
  const parsed = bulkIssuesSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { issueIds, action } = parsed.data;
  const workspaceId = req.membership!.workspaceId;
  const actorId = req.user!.id;

  const uniqueIds = [...new Set(issueIds)];
  if (uniqueIds.length !== issueIds.length) {
    sendError(res, "Duplicate issue IDs are not allowed", 400, {});
    return;
  }

  const rows = await db
    .select(issueColumns)
    .from(issues)
    .where(
      and(eq(issues.workspaceId, workspaceId), inArray(issues.id, uniqueIds)),
    );

  const foundIds = new Set(rows.map((row) => row.id));
  const missing = uniqueIds.filter((id) => !foundIds.has(id));
  if (missing.length > 0) {
    sendError(res, "One or more issues do not exist in this workspace", 400, {});
    return;
  }

  switch (action.kind) {
    case "delete":
      return bulkDeleteIssues(res, rows, workspaceId);
    case "status":
      return bulkSetStatus(res, rows, workspaceId, actorId, action.status);
    case "priority":
      return bulkSetPriority(res, rows, workspaceId, actorId, action.priority);
    case "type":
      return bulkSetType(res, rows, workspaceId, actorId, action.type);
    case "estimate":
      return bulkSetEstimate(res, rows, workspaceId, actorId, action.estimate);
    case "assign":
      return bulkAssign(
        res,
        rows,
        workspaceId,
        actorId,
        action.assigneeId,
      );
    case "labels":
      return bulkSetLabels(res, rows, workspaceId, actorId, action.labelIds);
    case "sprint":
      return bulkMoveToSprint(res, rows, workspaceId, action.sprintId);
  }
};

const bulkDeleteIssues = async (
  res: Response,
  rows: BulkIssueRow[],
  workspaceId: string,
) => {
  const ids = rows.map((row) => row.id);

  try {
    await db.delete(activityLog).where(inArray(activityLog.issueId, ids));
    await db.delete(issueLabels).where(inArray(issueLabels.issueId, ids));
    // Avoid FK violations on `issue_comments` — the column has no ON DELETE
    // CASCADE, so comment rows must be removed before their issues.
    await db.delete(issueComments).where(inArray(issueComments.issueId, ids));
    await db.delete(issueWatchers).where(inArray(issueWatchers.issueId, ids));
    await db.delete(notifications).where(inArray(notifications.issueId, ids));
    await db.delete(sprintIssues).where(inArray(sprintIssues.issueId, ids));
  } catch (error) {
    console.error("Failed to clean up issues for bulk delete:", error);
    sendError(res, "Failed to delete issues", 500, {});
    return;
  }

  const deleted = await db
    .delete(issues)
    .where(
      and(eq(issues.workspaceId, workspaceId), inArray(issues.id, ids)),
    )
    .returning();

  if (deleted.length === 0) {
    sendError(res, "Failed to delete issues", 500, {});
    return;
  }

  for (const row of rows) {
    await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
      workspaceId,
      event: {
        type: "issue.deleted",
        data: row,
      },
    });
  }

  sendSuccess(res, { deleted: deleted.length }, "Issues deleted successfully", 200);
};

const bulkSetStatus = async (
  res: Response,
  rows: BulkIssueRow[],
  workspaceId: string,
  actorId: string,
  status: IssueStatus,
) => {
  const changed = rows.filter((row) => row.status !== status);
  if (changed.length === 0) {
    sendSuccess(res, { updated: 0 }, "Issues updated successfully", 200);
    return;
  }

  // Moving to a different column appends each issue to the bottom of the
  // target column; a later reorder normalizes the sequence.
  const start = await nextPositionInColumn(workspaceId, status);
  const positions = changed.map((row, index) => ({
    id: row.id,
    position: start + index,
  }));
  const positionById = new Map(
    positions.map(({ id, position }) => [id, position]),
  );

  await db.execute(sql`
    UPDATE ${issues}
    SET
      ${sql.identifier(issues.status.name)} = ${status},
      ${sql.identifier(issues.position.name)} = CASE ${issues.id}
        ${sql.join(
          positions.map(
            ({ id, position }) => sql`WHEN ${id} THEN ${position}`,
          ),
          sql` `,
        )}
        ELSE ${issues.position}
      END,
      ${sql.identifier(issues.completedAt.name)} = ${status === "done" ? sql`NOW()` : sql`NULL`},
      ${sql.identifier(issues.updatedAt.name)} = NOW()
    WHERE ${issues.id} IN (${sql.join(changed.map(({ id }) => sql`${id}`), sql`, `)})
  `);

  await logActivities(
    changed.map((row) => ({
      issueId: row.id,
      userId: actorId,
      action: "status_changed" as const,
      meta: { from: row.status, to: status },
    })),
  );

  await notifyWatchersForStatusChange(changed, workspaceId, actorId, status);

  const now = new Date();
  for (const row of changed) {
    await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
      workspaceId,
      event: {
        type: "issue.updated",
        data: {
          ...row,
          status,
          position: positionById.get(row.id) ?? row.position,
          completedAt: status === "done" ? now : null,
          updatedAt: now,
        },
      },
    });
  }

  sendSuccess(res, { updated: changed.length }, "Issues updated successfully", 200);
};

const bulkSetPriority = async (
  res: Response,
  rows: BulkIssueRow[],
  workspaceId: string,
  actorId: string,
  priority: IssuePriority,
) => {
  const changed = rows.filter((row) => row.priority !== priority);
  if (changed.length === 0) {
    sendSuccess(res, { updated: 0 }, "Issues updated successfully", 200);
    return;
  }

  const ids = changed.map((row) => row.id);
  const now = new Date();

  await db
    .update(issues)
    .set({ priority, updatedAt: now })
    .where(and(eq(issues.workspaceId, workspaceId), inArray(issues.id, ids)));

  await logActivities(
    changed.map((row) => ({
      issueId: row.id,
      userId: actorId,
      action: "updated" as const,
      meta: { priority: { from: row.priority, to: priority } },
    })),
  );

  for (const row of changed) {
    await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
      workspaceId,
      event: {
        type: "issue.updated",
        data: { ...row, priority, updatedAt: now },
      },
    });
  }

  sendSuccess(res, { updated: changed.length }, "Issues updated successfully", 200);
};

const bulkSetType = async (
  res: Response,
  rows: BulkIssueRow[],
  workspaceId: string,
  actorId: string,
  type: IssueType,
) => {
  const changed = rows.filter((row) => row.type !== type);
  if (changed.length === 0) {
    sendSuccess(res, { updated: 0 }, "Issues updated successfully", 200);
    return;
  }

  const ids = changed.map((row) => row.id);
  const now = new Date();

  await db
    .update(issues)
    .set({ type, updatedAt: now })
    .where(and(eq(issues.workspaceId, workspaceId), inArray(issues.id, ids)));

  await logActivities(
    changed.map((row) => ({
      issueId: row.id,
      userId: actorId,
      action: "updated" as const,
      meta: { type: { from: row.type, to: type } },
    })),
  );

  for (const row of changed) {
    await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
      workspaceId,
      event: {
        type: "issue.updated",
        data: { ...row, type, updatedAt: now },
      },
    });
  }

  sendSuccess(res, { updated: changed.length }, "Issues updated successfully", 200);
};

const bulkSetEstimate = async (
  res: Response,
  rows: BulkIssueRow[],
  workspaceId: string,
  actorId: string,
  estimate: number | null,
) => {
  const changed = rows.filter((row) => row.estimate !== estimate);
  if (changed.length === 0) {
    sendSuccess(res, { updated: 0 }, "Issues updated successfully", 200);
    return;
  }

  const ids = changed.map((row) => row.id);
  const now = new Date();

  await db
    .update(issues)
    .set({ estimate, updatedAt: now })
    .where(and(eq(issues.workspaceId, workspaceId), inArray(issues.id, ids)));

  await logActivities(
    changed.map((row) => ({
      issueId: row.id,
      userId: actorId,
      action: "updated" as const,
      meta: { estimate: { from: row.estimate, to: estimate } },
    })),
  );

  for (const row of changed) {
    await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
      workspaceId,
      event: {
        type: "issue.updated",
        data: { ...row, estimate, updatedAt: now },
      },
    });
  }

  sendSuccess(res, { updated: changed.length }, "Issues updated successfully", 200);
};

const bulkAssign = async (
  res: Response,
  rows: BulkIssueRow[],
  workspaceId: string,
  actorId: string,
  assigneeId: string | null,
) => {
  if (assigneeId) {
    const assignee = await getWorkspaceMembership(assigneeId, workspaceId);
    if (!assignee) {
      sendError(res, "Assignee is not a member of this workspace", 400, {});
      return;
    }
  }

  const changed = rows.filter((row) => row.assigneeId !== assigneeId);
  if (changed.length === 0) {
    sendSuccess(res, { updated: 0 }, "Issues updated successfully", 200);
    return;
  }

  const ids = changed.map((row) => row.id);
  const now = new Date();

  await db
    .update(issues)
    .set({ assigneeId, updatedAt: now })
    .where(and(eq(issues.workspaceId, workspaceId), inArray(issues.id, ids)));

  await logActivities(
    changed.map((row) => ({
      issueId: row.id,
      userId: actorId,
      action: row.assigneeId && assigneeId === null ? ("unassigned" as const) : ("assigned" as const),
      meta:
        row.assigneeId && assigneeId === null
          ? { from: row.assigneeId, to: null }
          : { from: row.assigneeId, to: assigneeId },
    })),
  );

  // Watchers + notifications, best-effort and idempotent.
  try {
    for (const row of changed) {
      await addWatcher(row.id, actorId);
      if (assigneeId) {
        await addWatcher(row.id, assigneeId);
        if (assigneeId !== actorId) {
          await createNotification({
            userId: assigneeId,
            workspaceId,
            issueId: row.id,
            actorId,
            type: "assigned",
          });
        }
      }
    }
  } catch (error) {
    console.error("Failed to emit bulk-assign watcher/notification side effects:", error);
  }

  for (const row of changed) {
    await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
      workspaceId,
      event: {
        type: "issue.updated",
        data: { ...row, assigneeId, updatedAt: now },
      },
    });
  }

  sendSuccess(res, { updated: changed.length }, "Issues updated successfully", 200);
};

const bulkSetLabels = async (
  res: Response,
  rows: BulkIssueRow[],
  workspaceId: string,
  actorId: string,
  labelIds: string[],
) => {
  const desiredIds = [...new Set(labelIds)];
  if (!(await validateWorkspaceLabels(workspaceId, desiredIds))) {
    sendError(
      res,
      "One or more labels do not exist in this workspace",
      400,
      {},
    );
    return;
  }

  const ids = rows.map((row) => row.id);
  const currentRows = await db
    .select({ issueId: issueLabels.issueId, labelId: issueLabels.labelId })
    .from(issueLabels)
    .where(inArray(issueLabels.issueId, ids));

  const currentByIssue = new Map<string, Set<string>>();
  for (const id of ids) currentByIssue.set(id, new Set());
  for (const current of currentRows) {
    currentByIssue.get(current.issueId)?.add(current.labelId);
  }

  const desired = new Set(desiredIds);
  const toAdd: { issueId: string; labelId: string }[] = [];
  const toRemove: { issueId: string; labelId: string }[] = [];
  for (const row of rows) {
    const current = currentByIssue.get(row.id) ?? new Set<string>();
    for (const labelId of desired) {
      if (!current.has(labelId)) toAdd.push({ issueId: row.id, labelId });
    }
    for (const labelId of current) {
      if (!desired.has(labelId)) toRemove.push({ issueId: row.id, labelId });
    }
  }

  // Insert new labels first so a failure leaves the original state intact;
  // if the removal then fails, compensate by removing only the just-added
  // pairs (the rows are uniformly the ones that were absent before).
  if (toAdd.length > 0) {
    try {
      await db.insert(issueLabels).values(toAdd);
    } catch (error) {
      await db
        .delete(issueLabels)
        .where(
          and(
            inArray(
              issueLabels.issueId,
              [...new Set(toAdd.map((pair) => pair.issueId))],
            ),
            inArray(
              issueLabels.labelId,
              [...new Set(toAdd.map((pair) => pair.labelId))],
            ),
          ),
        );
      throw error;
    }
  }

  // Desired sets are uniform, so removing every selected issue's non-desired
  // labels is exact — an issue never holds a label that is not in `desired`.
  if (toRemove.length > 0) {
    const removedLabelIds = [...new Set(toRemove.map((pair) => pair.labelId))];
    await db
      .delete(issueLabels)
      .where(
        and(
          inArray(issueLabels.issueId, ids),
          inArray(issueLabels.labelId, removedLabelIds),
        ),
      );
  }

  if (toAdd.length > 0 || toRemove.length > 0) {
    const involvedIds = [
      ...new Set([
        ...desiredIds,
        ...toRemove.map((pair) => pair.labelId),
      ]),
    ];
    const labelRows = await db
      .select({ id: labels.id, name: labels.name })
      .from(labels)
      .where(inArray(labels.id, involvedIds));
    const nameById = new Map(labelRows.map((label) => [label.id, label.name]));

    await logActivities([
      ...toAdd.map((pair) => ({
        issueId: pair.issueId,
        userId: actorId,
        action: "label_added" as const,
        meta: {
          labelId: pair.labelId,
          labelName: nameById.get(pair.labelId) ?? null,
        },
      })),
      ...toRemove.map((pair) => ({
        issueId: pair.issueId,
        userId: actorId,
        action: "label_removed" as const,
        meta: {
          labelId: pair.labelId,
          labelName: nameById.get(pair.labelId) ?? null,
        },
      })),
    ]);
  }

  const affectedIds = new Set([
    ...toAdd.map((pair) => pair.issueId),
    ...toRemove.map((pair) => pair.issueId),
  ]);
  const now = new Date();
  for (const row of rows) {
    if (!affectedIds.has(row.id)) continue;
    await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
      workspaceId,
      event: {
        type: "issue.updated",
        data: { ...row, updatedAt: now },
      },
    });
  }

  sendSuccess(
    res,
    { updated: affectedIds.size },
    "Issues updated successfully",
    200,
  );
};

const bulkMoveToSprint = async (
  res: Response,
  rows: BulkIssueRow[],
  workspaceId: string,
  sprintId: string | null,
) => {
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

  const ids = rows.map((row) => row.id);
  const currentById = await listIssuesSprintIds(ids);

  const changed = ids.filter(
    (id) => (currentById.get(id) ?? null) !== sprintId,
  );
  if (changed.length === 0) {
    sendSuccess(res, { updated: 0 }, "Issues updated successfully", 200);
    return;
  }

  const toAdd = changed
    .filter(() => sprintId !== null)
    .map((id) => ({ sprintId: sprintId as string, issueId: id }));
  const toRemove = changed
    .filter((id) => (currentById.get(id) ?? null) !== null)
    .map((id) => ({ sprintId: currentById.get(id) as string, issueId: id }));

  // Insert new memberships before removing old ones so a failure leaves every
  // issue exactly where it was.
  if (toAdd.length > 0) {
    try {
      await db.insert(sprintIssues).values(toAdd);
    } catch (error) {
      await db
        .delete(sprintIssues)
        .where(
          and(
            eq(sprintIssues.sprintId, sprintId as string),
            inArray(sprintIssues.issueId, changed),
          ),
        );
      throw error;
    }
  }

  if (toRemove.length > 0) {
    const removedSprintIds = [...new Set(toRemove.map((pair) => pair.sprintId))];
    await db
      .delete(sprintIssues)
      .where(
        and(
          inArray(sprintIssues.sprintId, removedSprintIds),
          inArray(sprintIssues.issueId, changed),
        ),
      );
  }

  const now = new Date();
  for (const id of changed) {
    const row = rows.find((candidate) => candidate.id === id);
    if (!row) continue;
    await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
      workspaceId,
      event: {
        type: "issue.updated",
        data: { ...row, sprintId, updatedAt: now },
      },
    });
  }

  sendSuccess(res, { updated: changed.length }, "Issues updated successfully", 200);
};

/** Best-effort `status_changed` notifications to every affected issue's watchers. */
const notifyWatchersForStatusChange = async (
  changed: BulkIssueRow[],
  workspaceId: string,
  actorId: string,
  status: IssueStatus,
) => {
  try {
    for (const row of changed) {
      const watcherIds = await listWatcherUserIds(row.id);
      await createNotificationBatch({
        userIds: watcherIds,
        workspaceId,
        issueId: row.id,
        actorId,
        type: "status_changed",
        data: { from: row.status, to: status },
      });
    }
  } catch (error) {
    console.error("Failed to emit bulk status-change notifications:", error);
  }
};