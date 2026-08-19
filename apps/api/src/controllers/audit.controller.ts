import { Request, Response } from "express";
import { db } from "../db/index.js";
import { usersTable, workspaceAuditLog } from "../db/schema.js";
import { auditQuerySchema } from "@nimbus/types/schemas/audit.js";
import { count, desc, eq } from "drizzle-orm";
import { sendError, sendSuccess } from "../helpers/api.helper.js";

export const listWorkspaceAudit = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;

  const parsed = auditQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendError(res, "Invalid query parameters", 400, parsed.error.format());
    return;
  }

  const { limit, offset } = parsed.data;

  const [rows, totals] = await Promise.all([
    db
      .select({
        id: workspaceAuditLog.id,
        action: workspaceAuditLog.action,
        meta: workspaceAuditLog.meta,
        createdAt: workspaceAuditLog.createdAt,
        user: {
          id: usersTable.id,
          name: usersTable.name,
          avatarUrl: usersTable.avatarUrl,
        },
      })
      .from(workspaceAuditLog)
      .innerJoin(usersTable, eq(workspaceAuditLog.userId, usersTable.id))
      .where(eq(workspaceAuditLog.workspaceId, workspaceId))
      .orderBy(desc(workspaceAuditLog.createdAt), desc(workspaceAuditLog.id))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(workspaceAuditLog)
      .where(eq(workspaceAuditLog.workspaceId, workspaceId)),
  ]);

  sendSuccess(
    res,
    {
      items: rows,
      total: totals[0]?.total ?? 0,
      limit,
      offset,
    },
    "Audit log retrieved successfully",
  );
};
