import {
  createIssueTemplateSchema,
  updateIssueTemplateSchema,
} from "@nimbus/types/schemas/template.js";
import type { IssueType, RecurrenceFrequency } from "@nimbus/types/constants.js";
import { apiFetch } from "../../../lib/api";

/** A template as returned by the `/workspace/:ref/templates*` endpoints. */
export interface IssueTemplate {
  id: string;
  workspaceId: string;
  name: string;
  title: string;
  description: string | null;
  priority: "none" | "low" | "medium" | "high" | "urgent";
  type: IssueType;
  /** Integer story points (0–100); null = unestimated. */
  estimate: number | null;
  assigneeId: string | null;
  labelIds: string[];
  recurrence: RecurrenceFrequency;
  /** Scheduler-owned; `null` while recurrence is `none`. */
  nextRunAt: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

/** Input to `POST /workspace/:ref/templates`, validated against the shared schema. */
export interface CreateTemplateInput {
  name: string;
  title: string;
  description?: string | null;
  priority?: "none" | "low" | "medium" | "high" | "urgent";
  type?: IssueType;
  estimate?: number | null;
  assigneeId?: string | null;
  labelIds?: string[];
  recurrence?: RecurrenceFrequency;
}

/** Input to `PATCH /workspace/:ref/templates/:templateId`. */
export interface UpdateTemplateInput {
  name?: string;
  title?: string;
  description?: string | null;
  priority?: "none" | "low" | "medium" | "high" | "urgent";
  type?: IssueType;
  estimate?: number | null;
  assigneeId?: string | null;
  labelIds?: string[];
  recurrence?: RecurrenceFrequency;
}

/** `GET /workspace/:ref/templates` — every template in the workspace. */
export function fetchWorkspaceTemplates(
  workspaceRef: string,
): Promise<IssueTemplate[]> {
  return apiFetch<IssueTemplate[]>(`/workspace/${workspaceRef}/templates`);
}

/** `POST /workspace/:ref/templates` — creates a template. Requires the admin role. */
export function createWorkspaceTemplate(
  workspaceRef: string,
  input: CreateTemplateInput,
): Promise<IssueTemplate> {
  const parsed = createIssueTemplateSchema.parse(input);
  return apiFetch<IssueTemplate>(`/workspace/${workspaceRef}/templates`, {
    method: "POST",
    body: JSON.stringify(parsed),
  });
}

/** `PATCH /workspace/:ref/templates/:templateId` — partial update. Requires the admin role. */
export function updateWorkspaceTemplate(
  workspaceRef: string,
  templateId: string,
  input: UpdateTemplateInput,
): Promise<IssueTemplate> {
  const parsed = updateIssueTemplateSchema.parse(input);
  return apiFetch<IssueTemplate>(
    `/workspace/${workspaceRef}/templates/${templateId}`,
    {
      method: "PATCH",
      body: JSON.stringify(parsed),
    },
  );
}

/** `DELETE /workspace/:ref/templates/:templateId` — removes a template. Requires the admin role. */
export function deleteWorkspaceTemplate(
  workspaceRef: string,
  templateId: string,
): Promise<IssueTemplate> {
  return apiFetch<IssueTemplate>(
    `/workspace/${workspaceRef}/templates/${templateId}`,
    { method: "DELETE" },
  );
}

/** `POST /workspace/:ref/templates/:templateId/apply` — creates an issue from the template. */
export function applyWorkspaceTemplate(
  workspaceRef: string,
  templateId: string,
): Promise<unknown> {
  return apiFetch<unknown>(
    `/workspace/${workspaceRef}/templates/${templateId}/apply`,
    { method: "POST" },
  );
}