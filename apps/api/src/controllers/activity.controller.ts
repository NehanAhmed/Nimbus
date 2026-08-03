import { Request, Response } from "express";
import { db } from "../db/index.js";
import { activityLog, usersTable } from "../db/schema.js";
import { activityQuerySchema } from "@nimbus/types/schemas/activity.js";
import { count, desc, eq } from "drizzle-orm";
import { getWorkspaceIssue } from "../helpers/issue.helper.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { uuidParam } from "../helpers/params.js";

export const listIssueActivity = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueId = uuidParam(req.params.issueId);

  if (!issueId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const parsed = activityQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendError(res, "Invalid query parameters", 400, parsed.error.format());
    return;
  }

  const existing = await getWorkspaceIssue(issueId, workspaceId);

  if (!existing) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const { limit, offset } = parsed.data;

  const [rows, totals] = await Promise.all([
    db
      .select({
        id: activityLog.id,
        issueId: activityLog.issueId,
        action: activityLog.action,
        meta: activityLog.meta,
        createdAt: activityLog.createdAt,
        user: {
          id: usersTable.id,
          name: usersTable.name,
        },
      })
      .from(activityLog)
      .innerJoin(usersTable, eq(activityLog.userId, usersTable.id))
      .where(eq(activityLog.issueId, issueId))
      .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(activityLog)
      .where(eq(activityLog.issueId, issueId)),
  ]);

  sendSuccess(
    res,
    {
      items: rows,
      total: totals[0]?.total ?? 0,
      limit,
      offset,
    },
    "Activity retrieved successfully",
  );
};
