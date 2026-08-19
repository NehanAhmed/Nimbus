import { Request, Response } from "express";
import { db } from "../db/index.js";
import { issueLabels, labels } from "../db/schema.js";
import {
  createLabelSchema,
  updateLabelSchema,
} from "@nimbus/types/schemas/label.js";
import { and, eq } from "drizzle-orm";
import { getWorkspaceLabel, labelNameExists } from "../helpers/label.helper.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { logWorkspaceAudit } from "../helpers/audit.helper.js";
import { uuidParam } from "../helpers/params.js";
import { isUniqueViolation } from "../helpers/db.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";

export const createLabel = async (req: Request, res: Response) => {
  const parsed = createLabelSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { name, color } = parsed.data;
  const workspaceId = req.membership!.workspaceId;

  if (await labelNameExists(workspaceId, name)) {
    sendError(res, "A label with this name already exists", 409, {});
    return;
  }

  let label: typeof labels.$inferSelect | undefined;
  try {
    [label] = await db
      .insert(labels)
      .values({ workspaceId, name, color })
      .returning();
  } catch (error) {
    if (isUniqueViolation(error)) {
      sendError(res, "A label with this name already exists", 409, {});
      return;
    }
    throw error;
  }

  if (!label) {
    sendError(res, "Failed to create label", 500, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "label.created",
      data: label,
    },
  });

  sendSuccess(res, label, "Label created successfully", 201);
};

export const listLabels = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;

  const rows = await db
    .select()
    .from(labels)
    .where(eq(labels.workspaceId, workspaceId))
    .orderBy(labels.name);

  sendSuccess(res, rows, "Labels retrieved successfully");
};

export const getLabel = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const labelId = uuidParam(req.params.labelId);

  if (!labelId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const label = await getWorkspaceLabel(labelId, workspaceId);

  if (!label) {
    sendError(res, "Label not found", 404, {});
    return;
  }

  sendSuccess(res, label, "Label retrieved successfully");
};

export const updateLabel = async (req: Request, res: Response) => {
  const parsed = updateLabelSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { name, color } = parsed.data;
  const workspaceId = req.membership!.workspaceId;
  const labelId = uuidParam(req.params.labelId);

  if (!labelId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getWorkspaceLabel(labelId, workspaceId);

  if (!existing) {
    sendError(res, "Label not found", 404, {});
    return;
  }

  if (name !== undefined && (await labelNameExists(workspaceId, name, labelId))) {
    sendError(res, "A label with this name already exists", 409, {});
    return;
  }

  const updates: Partial<typeof labels.$inferInsert> = {};
  if (name !== undefined) updates.name = name;
  if (color !== undefined) updates.color = color;

  let updated: typeof labels.$inferSelect | undefined;
  try {
    [updated] = await db
      .update(labels)
      .set(updates)
      .where(and(eq(labels.id, labelId), eq(labels.workspaceId, workspaceId)))
      .returning();
  } catch (error) {
    if (isUniqueViolation(error)) {
      sendError(res, "A label with this name already exists", 409, {});
      return;
    }
    throw error;
  }

  if (!updated) {
    sendError(res, "Label not found", 404, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "label.updated",
      data: updated,
    },
  });

  sendSuccess(res, updated, "Label updated successfully", 200);
};

export const deleteLabel = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const labelId = uuidParam(req.params.labelId);

  if (!labelId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getWorkspaceLabel(labelId, workspaceId);

  if (!existing) {
    sendError(res, "Label not found", 404, {});
    return;
  }

  await db.delete(issueLabels).where(eq(issueLabels.labelId, labelId));

  const [deleted] = await db
    .delete(labels)
    .where(and(eq(labels.id, labelId), eq(labels.workspaceId, workspaceId)))
    .returning();

  if (!deleted) {
    sendError(res, "Label not found", 404, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "label.deleted",
      data: deleted,
    },
  });

  await logWorkspaceAudit({
    workspaceId,
    actorId: req.user!.id,
    action: "label_deleted",
    meta: { labelId: deleted.id, name: deleted.name, color: deleted.color },
  });

  sendSuccess(res, deleted, "Label deleted successfully", 200);
};
