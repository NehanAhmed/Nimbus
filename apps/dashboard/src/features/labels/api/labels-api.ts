import {
  createLabelSchema,
  updateLabelSchema,
} from "@nimbus/types/schemas/label.js";
import { apiFetch } from "../../../lib/api";

/** A label as returned by `GET /workspace/:ref/labels` and its CRUD endpoints. */
export interface WorkspaceLabel {
  id: string;
  workspaceId: string;
  name: string;
  color: string;
}

/** Input to `POST /workspace/:ref/labels`, validated against the shared schema. */
export interface CreateLabelInput {
  name: string;
  color: string;
}

/** Input to `PATCH /workspace/:ref/labels/:labelId`, validated against the shared schema. */
export interface UpdateLabelInput {
  name?: string;
  color?: string;
}

/** `GET /workspace/:ref/labels` — every label in the workspace, sorted by name. */
export function fetchWorkspaceLabels(
  workspaceRef: string,
): Promise<WorkspaceLabel[]> {
  return apiFetch<WorkspaceLabel[]>(`/workspace/${workspaceRef}/labels`);
}

/** `POST /workspace/:ref/labels` — creates a label. Requires the admin role. */
export function createWorkspaceLabel(
  workspaceRef: string,
  input: CreateLabelInput,
): Promise<WorkspaceLabel> {
  const parsed = createLabelSchema.parse(input);
  return apiFetch<WorkspaceLabel>(`/workspace/${workspaceRef}/labels`, {
    method: "POST",
    body: JSON.stringify(parsed),
  });
}

/** `PATCH /workspace/:ref/labels/:labelId` — partial label update. Requires the admin role. */
export function updateWorkspaceLabel(
  workspaceRef: string,
  labelId: string,
  input: UpdateLabelInput,
): Promise<WorkspaceLabel> {
  const parsed = updateLabelSchema.parse(input);
  return apiFetch<WorkspaceLabel>(`/workspace/${workspaceRef}/labels/${labelId}`, {
    method: "PATCH",
    body: JSON.stringify(parsed),
  });
}

/** `DELETE /workspace/:ref/labels/:labelId` — deletes a label and its issue associations. */
export function deleteWorkspaceLabel(
  workspaceRef: string,
  labelId: string,
): Promise<WorkspaceLabel> {
  return apiFetch<WorkspaceLabel>(`/workspace/${workspaceRef}/labels/${labelId}`, {
    method: "DELETE",
  });
}
