import { and, eq, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  activityLog,
  issueLabels,
  issues,
  labels,
} from "../db/schema.js";
import type { RecurrenceFrequency } from "@nimbus/types/constants.js";
import {
  nextIssueNumber,
  nextPositionInColumn,
} from "./issue.helper.js";
import { logActivities, logActivity } from "./activity.helper.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";
import {
  addWatcher,
  createNotification,
} from "./notification.helper.js";
import { getWorkspaceMembership } from "./workspace.helper.js";

/**
 * Nominal interval per recurrence frequency, in milliseconds. Used only for
 * the missed-runs re-anchor decision (see `reanchorNextRunAt`) — the actual
 * advance is computed by `nextRecurrenceDate`, which jumps whole calendar
 * units instead of adding fixed durations, so the schedule does not drift.
 */
const RECURRENCE_INTERVAL_MS: Record<
  Exclude<RecurrenceFrequency, "none">,
  number
> = {
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
  monthly: 30 * 24 * 60 * 60 * 1000,
};

/** Interval for a frequency, or `null` when recurrence is disabled. */
export function recurrenceIntervalMs(
  frequency: RecurrenceFrequency,
): number | null {
  if (frequency === "none") return null;
  return RECURRENCE_INTERVAL_MS[frequency];
}

/**
 * The next run instant for `frequency`, anchored at `from`:
 * - daily: +24h
 * - weekly: +7 days
 * - monthly: the same calendar day next month (UTC), clamped to the last day
 *   of that month (e.g. Jan 31 → Feb 28/29), preserving the wall-clock time
 * - none: `null` (recurrence disabled)
 */
export function nextRecurrenceDate(
  frequency: RecurrenceFrequency,
  from: Date,
): Date | null {
  switch (frequency) {
    case "none":
      return null;
    case "daily":
      return new Date(from.getTime() + 24 * 60 * 60 * 1000);
    case "weekly":
      return new Date(from.getTime() + 7 * 24 * 60 * 60 * 1000);
    case "monthly": {
      const next = new Date(from);
      const targetMonth = from.getUTCMonth() + 1;
      next.setUTCMonth(targetMonth, 1);
      const lastDay = new Date(
        Date.UTC(
          next.getUTCFullYear(),
          next.getUTCMonth() + 1,
          0,
        ),
      ).getUTCDate();
      next.setUTCDate(Math.min(from.getUTCDate(), lastDay));
      return next;
    }
  }
}

/**
 * Decides the next run after a scheduler tick found the template overdue.
 * If it is more than two intervals late (e.g. the process was down for a
 * while), re-anchor from `now` so missed runs are skipped rather than
 * replayed one-per-tick; otherwise advance from the old `nextRunAt` to keep
 * the original cadence. Monthly uses the 30-day threshold as a stand-in.
 */
export function reanchorNextRunAt(
  frequency: RecurrenceFrequency,
  nextRunAt: Date,
  now: Date,
): Date {
  const interval = recurrenceIntervalMs(frequency);
  if (!interval) return nextRunAt;
  const overdue = now.getTime() - nextRunAt.getTime();
  if (overdue > 2 * interval) {
    return nextRecurrenceDate(frequency, now) ?? nextRunAt;
  }
  return nextRecurrenceDate(frequency, nextRunAt) ?? nextRunAt;
}

/**
 * Clones a template into a new "todo" issue in the workspace. Used by both
 * the apply endpoint and the recurrence scheduler, so every code path shares
 * one implementation: next number → column position → insert → labels (with
 * compensation on failure) → activity log → watcher/notification side
 * effects → realtime events.
 *
 * Drift tolerance: a template's assignee or labels may have been removed
 * from the workspace since it was saved. The assignee is dropped (issue is
 * unassigned) and deleted labels are filtered out — creating the issue must
 * never fail because of stale template references.
 */
export async function createIssueFromTemplate(
  workspaceId: string,
  template: typeof import("../db/schema.js").issueTemplates.$inferSelect,
  actorId: string,
) {
  // Drift-correct the assignee (may have left the workspace).
  let assigneeId: string | null = template.assigneeId;
  if (
    assigneeId &&
    !(await getWorkspaceMembership(assigneeId, workspaceId))
  ) {
    assigneeId = null;
  }

  // Drift-correct the labels (may have been deleted since the template was
  // saved). Empty sets pass trivially; only surviving labels are applied.
  const requestedLabels = [...new Set(template.labelIds)];
  let validLabelIds: string[] = [];
  if (requestedLabels.length > 0) {
    const found = await db
      .select({ id: labels.id })
      .from(labels)
      .where(
        and(
          eq(labels.workspaceId, workspaceId),
          inArray(labels.id, requestedLabels),
        ),
      );
    validLabelIds = found.map((label) => label.id);
  }

  const number = await nextIssueNumber(workspaceId);
  const position = await nextPositionInColumn(workspaceId, "todo");

  const [issue] = await db
    .insert(issues)
    .values({
      workspaceId,
      number,
      title: template.title,
      description: template.description,
      status: "todo",
      priority: template.priority,
      type: template.type,
      estimate: template.estimate,
      position,
      assigneeId,
      createdById: actorId,
    })
    .returning();

  if (!issue) {
    return null;
  }

  try {
    if (validLabelIds.length > 0) {
      await db.insert(issueLabels).values(
        validLabelIds.map((labelId) => ({
          issueId: issue.id,
          labelId,
        })),
      );
    }
  } catch (error) {
    console.error("Failed to assign template labels to issue:", error);
    await db.delete(issueLabels).where(eq(issueLabels.issueId, issue.id));
    await db.delete(activityLog).where(eq(activityLog.issueId, issue.id));
    await db.delete(issues).where(eq(issues.id, issue.id));
    throw error;
  }

  await logActivity(issue.id, actorId, "created");

  if (validLabelIds.length > 0) {
    const labelRows = await db
      .select({ id: labels.id, name: labels.name })
      .from(labels)
      .where(inArray(labels.id, validLabelIds));
    const nameById = new Map(labelRows.map((label) => [label.id, label.name]));

    await logActivities(
      validLabelIds.map((labelId) => ({
        issueId: issue.id,
        userId: actorId,
        action: "label_added",
        meta: {
          labelId,
          labelName: nameById.get(labelId) ?? null,
        },
      })),
    );
  }

  if (assigneeId) {
    await logActivity(issue.id, actorId, "assigned", {
      from: null,
      to: assigneeId,
    });
  }

  // Watchers + notifications: creator and assignee auto-watch; the assignee
  // is notified. Idempotent and best-effort — a notification failure never
  // fails the create.
  try {
    await addWatcher(issue.id, actorId);
    if (assigneeId) await addWatcher(issue.id, assigneeId);

    if (assigneeId && assigneeId !== actorId) {
      await createNotification({
        userId: assigneeId,
        workspaceId,
        issueId: issue.id,
        actorId,
        type: "assigned",
      });
    }
  } catch (error) {
    console.error("Failed to emit watcher/notification side effects:", error);
  }

  const issuePayload = { ...issue, sprintId: null };

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "issue.created",
      data: issuePayload,
    },
  });
  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "template.applied",
      data: { templateId: template.id, issue: issuePayload },
    },
  });

  return issue;
}