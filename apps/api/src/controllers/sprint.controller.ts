import { Request, Response } from "express";
import { db } from "../db/index.js";
import { issues, sprintIssues, sprints } from "../db/schema.js";
import {
  addSprintIssuesSchema,
  createSprintSchema,
  removeSprintIssuesSchema,
  updateSprintSchema,
} from "@nimbus/types/schemas/sprint.js";
import { and, count, desc, eq, inArray, ne } from "drizzle-orm";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";

const getSprintById = async (sprintId: string, workspaceId: string) => {
  const [sprint] = await db
    .select()
    .from(sprints)
    .where(and(eq(sprints.id, sprintId), eq(sprints.workspaceId, workspaceId)));

  return sprint ?? null;
};

/**
 * Express 5 types `req.params` values as `string | string[]`; a plain route
 * param is always a string, so narrow it before use.
 */
const sprintIdParam = (req: Request): string | undefined => {
  const value = req.params.sprintId;
  if (Array.isArray(value)) return value[0];
  return value;
};

/** Converts a schema date (`string`/`null`/`undefined`) to a DB value. */
const toDateValue = (value: string | null | undefined) =>
  value === undefined
    ? undefined
    : value === null
      ? null
      : new Date(value);

/**
 * Activating a sprint is an "at most one active" invariant enforced by the
 * partial unique index; this flips any previously active sprint off. Called
 * after the target sprint's own write, so the invariant can never be violated.
 */
const deactivateOtherSprints = async (
  workspaceId: string,
  keepId: string,
): Promise<void> => {
  await db
    .update(sprints)
    .set({ isActive: false })
    .where(
      and(
        eq(sprints.workspaceId, workspaceId),
        eq(sprints.isActive, true),
        ne(sprints.id, keepId),
      ),
    );
};

export const listSprints = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;

  const rows = await db
    .select()
    .from(sprints)
    .where(eq(sprints.workspaceId, workspaceId))
    .orderBy(desc(sprints.createdAt));

  const counts = await db
    .select({ sprintId: sprintIssues.sprintId, total: count() })
    .from(sprintIssues)
    .groupBy(sprintIssues.sprintId);

  const countById = new Map(counts.map((row) => [row.sprintId, row.total]));

  sendSuccess(
    res,
    rows.map((sprint) => ({
      ...sprint,
      issueCount: countById.get(sprint.id) ?? 0,
    })),
    "Sprints retrieved successfully",
  );
};

export const createSprint = async (req: Request, res: Response) => {
  const parsed = createSprintSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { name, goal, isActive } = parsed.data;
  const startDate = toDateValue(parsed.data.startDate);
  const endDate = toDateValue(parsed.data.endDate);
  const workspaceId = req.membership!.workspaceId;

  const [sprint] = await db
    .insert(sprints)
    .values({
      workspaceId,
      name,
      goal: goal ?? null,
      startDate: startDate ?? null,
      endDate: endDate ?? null,
      isActive,
    })
    .returning();

  if (!sprint) {
    sendError(res, "Failed to create sprint", 500, {});
    return;
  }

  if (isActive) {
    await deactivateOtherSprints(workspaceId, sprint.id);
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: { type: "sprint.created", data: sprint },
  });

  sendSuccess(res, sprint, "Sprint created successfully", 201);
};

export const updateSprint = async (req: Request, res: Response) => {
  const parsed = updateSprintSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const sprintId = sprintIdParam(req);
  const workspaceId = req.membership!.workspaceId;

  if (!sprintId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getSprintById(sprintId, workspaceId);
  if (!existing) {
    sendError(res, "Sprint not found", 404, {});
    return;
  }

  const { name, goal, isActive } = parsed.data;
  const startDate = toDateValue(parsed.data.startDate);
  const endDate = toDateValue(parsed.data.endDate);

  const updates: Partial<typeof sprints.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (name !== undefined) updates.name = name;
  if (goal !== undefined) updates.goal = goal;
  if (startDate !== undefined) updates.startDate = startDate;
  if (endDate !== undefined) updates.endDate = endDate;
  if (isActive !== undefined) updates.isActive = isActive;

  const [updated] = await db
    .update(sprints)
    .set(updates)
    .where(and(eq(sprints.id, sprintId), eq(sprints.workspaceId, workspaceId)))
    .returning();

  if (!updated) {
    sendError(res, "Sprint not found", 404, {});
    return;
  }

  if (isActive === true) {
    await deactivateOtherSprints(workspaceId, sprintId);
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: { type: "sprint.updated", data: updated },
  });

  sendSuccess(res, updated, "Sprint updated successfully", 200);
};

export const deleteSprint = async (req: Request, res: Response) => {
  const sprintId = sprintIdParam(req);
  const workspaceId = req.membership!.workspaceId;

  if (!sprintId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getSprintById(sprintId, workspaceId);
  if (!existing) {
    sendError(res, "Sprint not found", 404, {});
    return;
  }

  const memberships = await db
    .select({ issueId: sprintIssues.issueId })
    .from(sprintIssues)
    .where(eq(sprintIssues.sprintId, sprintId));
  const issueIds = memberships.map((row) => row.issueId);

  // `sprint_issues` rows cascade on delete; the issueIds are published first so
  // the dashboard can return every affected issue to backlog.
  const [deleted] = await db
    .delete(sprints)
    .where(and(eq(sprints.id, sprintId), eq(sprints.workspaceId, workspaceId)))
    .returning();

  if (!deleted) {
    sendError(res, "Sprint not found", 404, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: { type: "sprint.deleted", data: { ...deleted, issueIds } },
  });

  sendSuccess(res, deleted, "Sprint deleted successfully", 200);
};

/**
 * Validates that every requested issue id exists in the workspace. Returns the
 * normalized unique ids, or `null` (with the error already sent) otherwise.
 */
const validateWorkspaceIssues = async (
  workspaceId: string,
  issueIds: string[],
  res: Response,
): Promise<string[] | null> => {
  const uniqueIds = [...new Set(issueIds)];
  if (uniqueIds.length !== issueIds.length) {
    sendError(res, "Duplicate issue IDs are not allowed", 400, {});
    return null;
  }

  const found = await db
    .select({ id: issues.id })
    .from(issues)
    .where(
      and(
        eq(issues.workspaceId, workspaceId),
        inArray(issues.id, uniqueIds),
      ),
    );

  if (found.length !== uniqueIds.length) {
    sendError(res, "One or more issues do not exist in this workspace", 400, {});
    return null;
  }

  return uniqueIds;
};

export const addIssuesToSprint = async (req: Request, res: Response) => {
  const parsed = addSprintIssuesSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const sprintId = sprintIdParam(req);
  const workspaceId = req.membership!.workspaceId;

  if (!sprintId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const sprint = await getSprintById(sprintId, workspaceId);
  if (!sprint) {
    sendError(res, "Sprint not found", 404, {});
    return;
  }

  const issueIds = await validateWorkspaceIssues(
    workspaceId,
    parsed.data.issueIds,
    res,
  );
  if (!issueIds) return;

  // Idempotent: an issue already in the sprint is a no-op, not an error.
  await db
    .insert(sprintIssues)
    .values(issueIds.map((issueId) => ({ sprintId, issueId })))
    .onConflictDoNothing();

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "sprint.issue.added",
      data: { workspaceId, sprintId, issueIds },
    },
  });

  sendSuccess(res, { sprintId, issueIds }, "Issues added to sprint successfully", 200);
};

export const removeIssuesFromSprint = async (req: Request, res: Response) => {
  const parsed = removeSprintIssuesSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const sprintId = sprintIdParam(req);
  const workspaceId = req.membership!.workspaceId;

  if (!sprintId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const sprint = await getSprintById(sprintId, workspaceId);
  if (!sprint) {
    sendError(res, "Sprint not found", 404, {});
    return;
  }

  const issueIds = await validateWorkspaceIssues(
    workspaceId,
    parsed.data.issueIds,
    res,
  );
  if (!issueIds) return;

  await db
    .delete(sprintIssues)
    .where(
      and(
        eq(sprintIssues.sprintId, sprintId),
        inArray(sprintIssues.issueId, issueIds),
      ),
    );

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "sprint.issue.removed",
      data: { workspaceId, sprintId, issueIds },
    },
  });

  sendSuccess(res, { sprintId, issueIds }, "Issues removed from sprint successfully", 200);
};
