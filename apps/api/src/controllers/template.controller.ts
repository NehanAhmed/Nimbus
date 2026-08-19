import { Request, Response } from "express";
import { and, asc, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { issueTemplates } from "../db/schema.js";
import {
  createIssueTemplateSchema,
  updateIssueTemplateSchema,
} from "@nimbus/types/schemas/template.js";
import { sendError, sendSuccess } from "../helpers/api.helper.js";
import { uuidParam } from "../helpers/params.js";
import { getWorkspaceMembership } from "../helpers/workspace.helper.js";
import { validateWorkspaceLabels } from "../helpers/label.helper.js";
import {
  createIssueFromTemplate,
  nextRecurrenceDate,
} from "../helpers/template.helper.js";
import { publishMessage } from "../redis/publisher.js";
import { WORKSPACE_EVENTS_CHANNEL } from "../redis/channels.js";

type TemplateRow = typeof issueTemplates.$inferSelect;

const getWorkspaceTemplate = async (
  templateId: string,
  workspaceId: string,
): Promise<TemplateRow | undefined> => {
  const [template] = await db
    .select()
    .from(issueTemplates)
    .where(
      and(
        eq(issueTemplates.id, templateId),
        eq(issueTemplates.workspaceId, workspaceId),
      ),
    );
  return template;
};

/** Validates the assignee + labels a template references, if any. */
async function validateTemplateReferences(
  workspaceId: string,
  assigneeId: string | null | undefined,
  labelIds: string[] | undefined,
): Promise<string | null> {
  if (assigneeId) {
    const assignee = await getWorkspaceMembership(assigneeId, workspaceId);
    if (!assignee) {
      return "Assignee is not a member of this workspace";
    }
  }
  if (labelIds && labelIds.length > 0) {
    if (!(await validateWorkspaceLabels(workspaceId, labelIds))) {
      return "One or more labels do not exist in this workspace";
    }
  }
  return null;
}

export const listTemplates = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;

  const templates = await db
    .select()
    .from(issueTemplates)
    .where(eq(issueTemplates.workspaceId, workspaceId))
    .orderBy(asc(issueTemplates.name));

  sendSuccess(res, templates, "Templates retrieved successfully");
};

export const createTemplate = async (req: Request, res: Response) => {
  const parsed = createIssueTemplateSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const { name, title, description, priority, type, estimate, assigneeId, labelIds, recurrence } =
    parsed.data;
  const workspaceId = req.membership!.workspaceId;
  const createdById = req.user!.id;

  const uniqueLabelIds = labelIds ? [...new Set(labelIds)] : [];
  const referenceError = await validateTemplateReferences(
    workspaceId,
    assigneeId,
    uniqueLabelIds,
  );
  if (referenceError) {
    sendError(res, referenceError, 400, {});
    return;
  }

  // Recurring templates start their schedule at the next cadence instant, so
  // saving a template does not immediately spawn an issue.
  const nextRunAt =
    recurrence === "none" ? null : nextRecurrenceDate(recurrence, new Date());

  let template;
  try {
    [template] = await db
      .insert(issueTemplates)
      .values({
        workspaceId,
        name,
        title,
        description: description ?? null,
        priority,
        type,
        estimate: estimate ?? null,
        assigneeId: assigneeId ?? null,
        labelIds: uniqueLabelIds,
        recurrence,
        nextRunAt,
        createdById,
      })
      .returning();
  } catch (error) {
    // The unique (workspaceId, name) index turns a duplicate name into a
    // constraint violation — surface it as a plain conflict.
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "23505"
    ) {
      sendError(res, "A template with this name already exists", 409, {});
      return;
    }
    throw error;
  }

  if (!template) {
    sendError(res, "Failed to create template", 500, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "template.created",
      data: template,
    },
  });

  sendSuccess(res, template, "Template created successfully", 201);
};

export const updateTemplate = async (req: Request, res: Response) => {
  const parsed = updateIssueTemplateSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, "Invalid request body", 400, parsed.error.format());
    return;
  }

  const workspaceId = req.membership!.workspaceId;
  const templateId = uuidParam(req.params.templateId);
  if (!templateId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const existing = await getWorkspaceTemplate(templateId, workspaceId);
  if (!existing) {
    sendError(res, "Template not found", 404, {});
    return;
  }

  const {
    name,
    title,
    description,
    priority,
    type,
    estimate,
    assigneeId,
    labelIds,
    recurrence,
  } = parsed.data;

  const referenceError = await validateTemplateReferences(
    workspaceId,
    assigneeId,
    labelIds,
  );
  if (referenceError) {
    sendError(res, referenceError, 400, {});
    return;
  }

  // next_run_at is scheduler-owned: only recomputed when the recurrence
  // actually changes. Switching to none clears it; switching from none (or to
  // another frequency) re-anchors from now.
  let nextRunAt = existing.nextRunAt;
  if (recurrence !== undefined && recurrence !== existing.recurrence) {
    nextRunAt =
      recurrence === "none" ? null : nextRecurrenceDate(recurrence, new Date());
  }

  const [updated] = await db
    .update(issueTemplates)
    .set({
      ...(name !== undefined ? { name } : {}),
      ...(title !== undefined ? { title } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(priority !== undefined ? { priority } : {}),
      ...(type !== undefined ? { type } : {}),
      ...(estimate !== undefined ? { estimate } : {}),
      ...(assigneeId !== undefined ? { assigneeId } : {}),
      ...(labelIds !== undefined
        ? { labelIds: [...new Set(labelIds)] }
        : {}),
      ...(recurrence !== undefined ? { recurrence } : {}),
      ...(nextRunAt !== undefined ? { nextRunAt } : {}),
    })
    .where(and(eq(issueTemplates.id, templateId), eq(issueTemplates.workspaceId, workspaceId)))
    .returning();

  if (!updated) {
    sendError(res, "Failed to update template", 500, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "template.updated",
      data: updated,
    },
  });

  sendSuccess(res, updated, "Template updated successfully");
};

export const deleteTemplate = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const templateId = uuidParam(req.params.templateId);
  if (!templateId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const [deleted] = await db
    .delete(issueTemplates)
    .where(
      and(
        eq(issueTemplates.id, templateId),
        eq(issueTemplates.workspaceId, workspaceId),
      ),
    )
    .returning();

  if (!deleted) {
    sendError(res, "Template not found", 404, {});
    return;
  }

  await publishMessage(WORKSPACE_EVENTS_CHANNEL, {
    workspaceId,
    event: {
      type: "template.deleted",
      data: deleted,
    },
  });

  sendSuccess(res, deleted, "Template deleted successfully");
};

export const applyTemplate = async (req: Request, res: Response) => {
  const workspaceId = req.membership!.workspaceId;
  const templateId = uuidParam(req.params.templateId);
  if (!templateId) {
    sendError(res, "Invalid request", 400, {});
    return;
  }

  const template = await getWorkspaceTemplate(templateId, workspaceId);
  if (!template) {
    sendError(res, "Template not found", 404, {});
    return;
  }

  const issue = await createIssueFromTemplate(
    workspaceId,
    template,
    req.user!.id,
  );
  if (!issue) {
    sendError(res, "Failed to create issue from template", 500, {});
    return;
  }

  sendSuccess(
    res,
    { ...issue, sprintId: null },
    "Issue created from template",
    201,
  );
};