import { Request, Response } from "express";
import { and, count, desc, eq, isNull } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  issues,
  notifications,
  usersTable,
  workspaces,
} from "../db/schema.js";
import { notificationQuerySchema } from "@nimbus/types/schemas/notification.js";
import type { NotificationType } from "@nimbus/types/constants.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { uuidParam } from "../helpers/params.js";

const selectNotification = {
  id: notifications.id,
  type: notifications.type,
  data: notifications.data,
  readAt: notifications.readAt,
  createdAt: notifications.createdAt,
  issueId: notifications.issueId,
  issueNumber: issues.number,
  issueTitle: issues.title,
  workspaceId: notifications.workspaceId,
  workspaceSlug: workspaces.slug,
  workspaceName: workspaces.name,
  actorId: notifications.actorId,
  actorName: usersTable.name,
};

export const listNotifications = async (req: Request, res: Response) => {
  const parsed = notificationQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendError(res, "Invalid query parameters", 400, parsed.error.format());
    return;
  }

  const userId = req.user!.id;
  const { limit, offset } = parsed.data;
  const unreadOnly = parsed.data.unreadOnly ?? false;

  const where = unreadOnly
    ? and(eq(notifications.userId, userId), isNull(notifications.readAt))
    : eq(notifications.userId, userId);

  const [rows, totals, unreadRows] = await Promise.all([
    db
      .select(selectNotification)
      .from(notifications)
      .innerJoin(issues, eq(notifications.issueId, issues.id))
      .innerJoin(workspaces, eq(notifications.workspaceId, workspaces.id))
      .leftJoin(usersTable, eq(notifications.actorId, usersTable.id))
      .where(where)
      .orderBy(desc(notifications.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(notifications)
      .where(eq(notifications.userId, userId)),
    db
      .select({ total: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt))),
  ]);

  sendSuccess(
    res,
    {
      items: rows,
      total: totals[0]?.total ?? 0,
      unreadCount: unreadRows[0]?.total ?? 0,
      limit,
      offset,
    },
    "Notifications retrieved successfully",
  );
};

/** `PATCH /notifications/:notificationId/read` — marks one notification read. */
export const markNotificationRead = async (req: Request, res: Response) => {
  const { notificationId } = req.params;
  const notificationIdParam = uuidParam(notificationId);
  if (!notificationIdParam) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const [updated] = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.id, notificationIdParam),
        eq(notifications.userId, req.user!.id),
      ),
    )
    .returning({ id: notifications.id, readAt: notifications.readAt });

  if (!updated) {
    sendError(res, "Notification not found", 404, {});
    return;
  }

  sendSuccess(res, updated, "Notification marked as read", 200);
};

/** `PATCH /notifications/read-all` — marks every unread notification read. */
export const markAllNotificationsRead = async (req: Request, res: Response) => {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.userId, req.user!.id),
        isNull(notifications.readAt),
      ),
    );

  sendSuccess(res, null, "All notifications marked as read", 200);
};

/** Response type shape for the dashboard's bell + notifications page. */
export interface NotificationItem {
  id: string;
  type: NotificationType;
  data: unknown;
  readAt: string | null;
  createdAt: string;
  issueId: string;
  issueNumber: number;
  issueTitle: string;
  workspaceId: string;
  workspaceSlug: string;
  workspaceName: string;
  actorId: string | null;
  actorName: string | null;
}
