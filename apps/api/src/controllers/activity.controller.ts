import { Request, Response } from "express";
import { db } from "../db/index.js";
import { activityLog, usersTable } from "../db/schema.js";
import { activityQuerySchema } from "@nimbus/types/schemas/activity.js";
import { count, desc, eq } from "drizzle-orm";
import { getWorkspaceIssueByRef } from "../helpers/issue.helper.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { parseIssueRef } from "../helpers/params.js";

export const listIssueActivity = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueRef = req.params.issueRef ?? req.params.issueId;

  if (!issueRef || !parseIssueRef(issueRef)) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const parsed = activityQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendError(res, "Invalid query parameters", 400, parsed.error.format());
    return;
  }

  const existing = await getWorkspaceIssueByRef(issueRef, workspaceId);

  if (!existing) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const issueId = existing.id;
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
          avatarUrl: usersTable.avatarUrl,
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
