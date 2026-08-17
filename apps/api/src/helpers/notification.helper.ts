import { and, eq } from "drizzle-orm";
import type { NotificationType } from "@nimbus/types/constants.js";
import { db } from "../db/index.js";
import {
  issueWatchers,
  notifications,
  usersTable,
  type notifications as notificationsTable,
} from "../db/schema.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";

type NotificationRow = typeof notificationsTable.$inferSelect;

/** Adds a watcher if they aren't already watching. Idempotent. */
export const addWatcher = async (
  issueId: string,
  userId: string,
): Promise<void> => {
  await db
    .insert(issueWatchers)
    .values({ issueId, userId })
    .onConflictDoNothing();
};

/** Removes a watcher if present. Idempotent. */
export const removeWatcher = async (
  issueId: string,
  userId: string,
): Promise<void> => {
  await db
    .delete(issueWatchers)
    .where(
      and(eq(issueWatchers.issueId, issueId), eq(issueWatchers.userId, userId)),
    );
};

/** Returns the user ids currently watching an issue. */
export const listWatcherUserIds = async (issueId: string): Promise<string[]> => {
  const rows = await db
    .select({ userId: issueWatchers.userId })
    .from(issueWatchers)
    .where(eq(issueWatchers.issueId, issueId));
  return rows.map((row) => row.userId);
};

/** Whether `userId` is watching `issueId`. */
export const isWatching = async (
  issueId: string,
  userId: string,
): Promise<boolean> => {
  const [row] = await db
    .select({ userId: issueWatchers.userId })
    .from(issueWatchers)
    .where(
      and(eq(issueWatchers.issueId, issueId), eq(issueWatchers.userId, userId)),
    )
    .limit(1);
  return Boolean(row);
};

/** Resolves an actor's display name once for a batch of notifications. */
async function resolveActorName(actorId: string | null): Promise<string | null> {
  if (!actorId) return null;
  const [actor] = await db
    .select({ name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.id, actorId));
  return actor?.name ?? null;
}

/** Publishes each inserted notification as a targeted realtime event. */
async function publishNotifications(
  rows: NotificationRow[],
  actorId: string | null,
): Promise<void> {
  if (rows.length === 0) return;
  const actorName = await resolveActorName(actorId);

  for (const row of rows) {
    await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
      workspaceId: row.workspaceId,
      targetUserId: row.userId,
      event: {
        type: "notification.created",
        data: {
          id: row.id,
          userId: row.userId,
          workspaceId: row.workspaceId,
          issueId: row.issueId,
          actorId: row.actorId,
          actorName,
          type: row.type,
          data: row.data,
          readAt: row.readAt,
          createdAt: row.createdAt,
        },
      },
    });
  }
}

interface NotificationInput {
  userId: string;
  workspaceId: string;
  issueId: string;
  actorId: string | null;
  type: NotificationType;
  data?: Record<string, unknown> | null;
}

/**
 * Inserts a notification for a recipient and publishes a `notification.created`
 * realtime event to their sockets. Skips the insert+publish entirely when the
 * actor is the recipient (no self-notifications). The published row carries a
 * resolved actor name for the client's bell, so no follow-up fetch is needed.
 */
export const createNotification = async (
  input: NotificationInput,
): Promise<void> => {
  if (input.actorId === input.userId) return;

  const rows = await db
    .insert(notifications)
    .values({
      userId: input.userId,
      workspaceId: input.workspaceId,
      issueId: input.issueId,
      actorId: input.actorId,
      type: input.type,
      data: input.data ?? null,
    })
    .returning();

  await publishNotifications(rows, input.actorId);
};

/**
 * Creates the same notification for many recipients at once (e.g. every
 * watcher of an issue). Dedupes by recipient, uses a single bulk insert, and
 * publishes each row as its own targeted realtime event.
 */
export const createNotificationBatch = async (
  input: Omit<NotificationInput, "userId"> & { userIds: string[] },
): Promise<void> => {
  const recipients = [...new Set(input.userIds)].filter(
    (userId) => userId !== input.actorId,
  );
  if (recipients.length === 0) return;

  const rows = await db
    .insert(notifications)
    .values(
      recipients.map((userId) => ({
        userId,
        workspaceId: input.workspaceId,
        issueId: input.issueId,
        actorId: input.actorId,
        type: input.type,
        data: input.data ?? null,
      })),
    )
    .returning();

  await publishNotifications(rows, input.actorId);
};
