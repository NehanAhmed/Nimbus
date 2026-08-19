import { Request, Response } from "express";
import { and, eq, or } from "drizzle-orm";
import {
  createViewSchema,
  updateViewSchema,
} from "@nimbus/types/schemas/view.js";
import { db } from "../db/index.js";
import { savedViews } from "../db/schema.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { uuidParam } from "../helpers/params.js";
import { isUniqueViolation } from "../helpers/db.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";

export const listViews = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const userId = req.user!.id;

  // Own views + shared views, name-sorted. Private views belonging to other
  // members are never visible.
  const rows = await db
    .select()
    .from(savedViews)
    .where(
      and(
        eq(savedViews.workspaceId, workspaceId),
        or(
          eq(savedViews.ownerId, userId),
          eq(savedViews.shared, true),
        ),
      ),
    )
    .orderBy(savedViews.name);

  sendSuccess(res, rows, "Views retrieved successfully");
};

export const createView = async (req: Request, res: Response) => {
  const parsed = createViewSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { name, shared, filters } = parsed.data;
  const workspaceId = req.membership!.workspaceId;
  const ownerId = req.user!.id;

  let view: typeof savedViews.$inferSelect | undefined;
  try {
    [view] = await db
      .insert(savedViews)
      .values({ workspaceId, ownerId, name, shared, filters })
      .returning();
  } catch (error) {
    if (isUniqueViolation(error)) {
      sendError(res, "A view with this name already exists", 409, {});
      return;
    }
    throw error;
  }

  if (!view) {
    sendError(res, "Failed to create view", 500, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "view.created",
      data: view,
    },
  });

  sendSuccess(res, view, "View created successfully", 201);
};

/**
 * Shared authorization guard for update/delete: a view's owner may always
 * manage it; admins/owners may also manage shared views (they are workspace
 * content). Private views of other members are off-limits to everyone else.
 */
function canManageView(
  view: typeof savedViews.$inferSelect,
  userId: string,
  role: string,
): boolean {
  if (view.ownerId === userId) return true;
  return view.shared && (role === "admin" || role === "owner");
}

export const updateView = async (req: Request, res: Response) => {
  const parsed = updateViewSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { name, shared, filters } = parsed.data;
  const workspaceId = req.membership!.workspaceId;
  const viewId = uuidParam(req.params.viewId);

  if (!viewId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getWorkspaceView(viewId, workspaceId);
  if (!existing) {
    sendError(res, "View not found", 404, {});
    return;
  }

  if (!canManageView(existing, req.user!.id, req.membership!.role)) {
    sendError(res, "You do not have permission to edit this view", 403, {});
    return;
  }

  const updates: Partial<typeof savedViews.$inferInsert> = {};
  if (name !== undefined) updates.name = name;
  if (shared !== undefined) updates.shared = shared;
  if (filters !== undefined) updates.filters = filters;

  let updated: typeof savedViews.$inferSelect | undefined;
  try {
    [updated] = await db
      .update(savedViews)
      .set(updates)
      .where(and(eq(savedViews.id, viewId), eq(savedViews.workspaceId, workspaceId)))
      .returning();
  } catch (error) {
    if (isUniqueViolation(error)) {
      sendError(res, "A view with this name already exists", 409, {});
      return;
    }
    throw error;
  }

  if (!updated) {
    sendError(res, "View not found", 404, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "view.updated",
      data: updated,
    },
  });

  sendSuccess(res, updated, "View updated successfully", 200);
};

export const deleteView = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const viewId = uuidParam(req.params.viewId);

  if (!viewId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getWorkspaceView(viewId, workspaceId);
  if (!existing) {
    sendError(res, "View not found", 404, {});
    return;
  }

  if (!canManageView(existing, req.user!.id, req.membership!.role)) {
    sendError(res, "You do not have permission to delete this view", 403, {});
    return;
  }

  const [deleted] = await db
    .delete(savedViews)
    .where(and(eq(savedViews.id, viewId), eq(savedViews.workspaceId, workspaceId)))
    .returning();

  if (!deleted) {
    sendError(res, "View not found", 404, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "view.deleted",
      data: deleted,
    },
  });

  sendSuccess(res, deleted, "View deleted successfully", 200);
};

/** Fetches a saved view scoped to a workspace, or `null`. */
async function getWorkspaceView(
  viewId: string,
  workspaceId: string,
): Promise<typeof savedViews.$inferSelect | undefined> {
  const [row] = await db
    .select()
    .from(savedViews)
    .where(and(eq(savedViews.id, viewId), eq(savedViews.workspaceId, workspaceId)));
  return row;
}