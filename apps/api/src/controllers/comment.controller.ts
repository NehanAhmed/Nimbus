import { Request, Response } from "express";
import { db } from "../db/index.js";
import { issueComments, usersTable } from "../db/schema.js";
import {
  commentQuerySchema,
  createCommentSchema,
  updateCommentSchema,
} from "@nimbus/types/schemas/comment.js";
import { asc, count, eq, inArray } from "drizzle-orm";
import {
  getCommentById,
  resolveThreadParent,
} from "../helpers/comment.helper.js";
import { getWorkspaceIssueByRef } from "../helpers/issue.helper.js";
import { hasRole } from "../helpers/rbac.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { parseIssueRef, uuidParam } from "../helpers/params.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";
import {
  addWatcher,
  createNotificationBatch,
  listWatcherUserIds,
} from "../helpers/notification.helper.js";
import {
  extractMentionedUserIds,
  getWorkspaceMembers,
} from "../helpers/mention.helper.js";

const selectCommentAuthor = {
  id: issueComments.id,
  issueId: issueComments.issueId,
  authorId: issueComments.authorId,
  body: issueComments.body,
  parentCommentId: issueComments.parentCommentId,
  createdAt: issueComments.createdAt,
  updatedAt: issueComments.updatedAt,
  author: {
    id: usersTable.id,
    name: usersTable.name,
    avatarUrl: usersTable.avatarUrl,
  },
};

export const listComments = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const issueRef = req.params.issueRef ?? req.params.issueId;

  if (!issueRef || !parseIssueRef(issueRef)) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const parsed = commentQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendError(res, "Invalid query parameters", 400, parsed.error.format());
    return;
  }

  const issue = await getWorkspaceIssueByRef(issueRef, workspaceId);
  if (!issue) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const { limit, offset } = parsed.data;

  const [rows, totals] = await Promise.all([
    db
      .select(selectCommentAuthor)
      .from(issueComments)
      .innerJoin(usersTable, eq(issueComments.authorId, usersTable.id))
      .where(eq(issueComments.issueId, issue.id))
      // Oldest first so the client can build a linear thread; the client
      // groups replies under their root parent.
      .orderBy(asc(issueComments.createdAt), asc(issueComments.id))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(issueComments)
      .where(eq(issueComments.issueId, issue.id)),
  ]);

  sendSuccess(
    res,
    {
      items: rows,
      total: totals[0]?.total ?? 0,
      limit,
      offset,
    },
    "Comments retrieved successfully",
  );
};

export const createComment = async (req: Request, res: Response) => {
  const parsed = createCommentSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const workspaceId = req.membership!.workspaceId;
  const issueRef = req.params.issueRef ?? req.params.issueId;

  if (!issueRef || !parseIssueRef(issueRef)) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const issue = await getWorkspaceIssueByRef(issueRef, workspaceId);
  if (!issue) {
    sendError(res, "Issue not found", 404, {});
    return;
  }

  const { body, parentCommentId } = parsed.data;
  const authorId = req.user!.id;

  // Replies to replies collapse onto the root comment so the thread stays
  // single-level. `undefined` means the parent is invalid; `null` means root.
  const normalizedParent = await resolveThreadParent(parentCommentId, issue.id);
  if (normalizedParent === undefined) {
    sendError(res, "Parent comment does not belong to this issue", 400, {});
    return;
  }

  const [comment] = await db
    .insert(issueComments)
    .values({
      issueId: issue.id,
      authorId,
      body,
      parentCommentId: normalizedParent,
    })
    .returning();

  if (!comment) {
    sendError(res, "Failed to create comment", 500, {});
    return;
  }

  const [withAuthor] = await db
    .select(selectCommentAuthor)
    .from(issueComments)
    .innerJoin(usersTable, eq(issueComments.authorId, usersTable.id))
    .where(eq(issueComments.id, comment.id));

  // Watchers + notifications, best-effort and idempotent: the commenter
  // auto-watches; every existing watcher (except the author) is notified of
  // the new comment; anyone @-mentioned in the body is notified too.
  try {
    await addWatcher(issue.id, authorId);

    const watcherIds = await listWatcherUserIds(issue.id);
    await createNotificationBatch({
      userIds: watcherIds,
      workspaceId,
      issueId: issue.id,
      actorId: authorId,
      type: "commented",
    });

    const mentionedIds = extractMentionedUserIds(
      body,
      await getWorkspaceMembers(workspaceId),
      authorId,
    );
    if (mentionedIds.length > 0) {
      await createNotificationBatch({
        userIds: mentionedIds,
        workspaceId,
        issueId: issue.id,
        actorId: authorId,
        type: "mentioned",
      });
    }
  } catch (error) {
    console.error("Failed to emit watcher/notification side effects:", error);
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "comment.created",
      data: { ...(withAuthor ?? comment), workspaceId },
    },
  });

  sendSuccess(res, withAuthor ?? comment, "Comment created successfully", 201);
};

export const updateComment = async (req: Request, res: Response) => {
  const parsed = updateCommentSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const workspaceId = req.membership!.workspaceId;
  const commentId = uuidParam(req.params.commentId);

  if (!commentId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getCommentById(commentId);
  if (!existing) {
    sendError(res, "Comment not found", 404, {});
    return;
  }

  // Guard the issue belongs to the workspace the requester is a member of.
  const issue = await getWorkspaceIssueByRef(existing.issueId, workspaceId);
  if (!issue) {
    sendError(res, "Comment not found", 404, {});
    return;
  }

  if (existing.authorId !== req.user!.id) {
    sendError(res, "You do not have permission to edit this comment", 403, {});
    return;
  }

  const { body } = parsed.data;

  const [updated] = await db
    .update(issueComments)
    .set({ body, updatedAt: new Date() })
    .where(eq(issueComments.id, commentId))
    .returning();

  if (!updated) {
    sendError(res, "Comment not found", 404, {});
    return;
  }

  const [withAuthor] = await db
    .select(selectCommentAuthor)
    .from(issueComments)
    .innerJoin(usersTable, eq(issueComments.authorId, usersTable.id))
    .where(eq(issueComments.id, commentId));

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "comment.updated",
      data: { ...(withAuthor ?? updated), workspaceId },
    },
  });

  sendSuccess(res, withAuthor ?? updated, "Comment updated successfully", 200);
};

export const deleteComment = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const commentId = uuidParam(req.params.commentId);

  if (!commentId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getCommentById(commentId);
  if (!existing) {
    sendError(res, "Comment not found", 404, {});
    return;
  }

  const issue = await getWorkspaceIssueByRef(existing.issueId, workspaceId);
  if (!issue) {
    sendError(res, "Comment not found", 404, {});
    return;
  }

  const isAuthor = existing.authorId === req.user!.id;
  if (!isAuthor && !hasRole(req.membership!.role, "admin")) {
    sendError(res, "You do not have permission to delete this comment", 403, {});
    return;
  }

  // Child replies reference their root parent; delete them first so the parent
  // FK is never violated. No transactions — keep the full child rows so the
  // parent deletion failure can restore them.
  const children = await db
    .select({
      id: issueComments.id,
      authorId: issueComments.authorId,
      body: issueComments.body,
      createdAt: issueComments.createdAt,
      updatedAt: issueComments.updatedAt,
    })
    .from(issueComments)
    .where(eq(issueComments.parentCommentId, commentId));

  const childIds = children.map((child) => child.id);
  if (childIds.length > 0) {
    await db.delete(issueComments).where(inArray(issueComments.id, childIds));
  }

  let deleted;
  try {
    [deleted] = await db
      .delete(issueComments)
      .where(eq(issueComments.id, commentId))
      .returning();
  } catch (error) {
    if (childIds.length > 0) {
      // Restore children to their original parent on failure.
      await db.insert(issueComments).values(
        children.map((child) => ({
          ...child,
          issueId: existing.issueId,
          parentCommentId: commentId,
        })),
      );
    }
    throw error;
  }

  if (!deleted) {
    sendError(res, "Comment not found", 404, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "comment.deleted",
      data: { ...deleted, deletedCommentIds: [...childIds, commentId], workspaceId },
    },
  });

  sendSuccess(res, { ...deleted, deletedCommentIds: [...childIds, commentId] }, "Comment deleted successfully", 200);
};
