import type {
  IssuePriority,
  IssueStatus,
  IssueType,
} from "@nimbus/types/constants.js";
import {
  createViewSchema,
  updateViewSchema,
} from "@nimbus/types/schemas/view.js";
import { apiFetch } from "../../../lib/api";

/** A saved view's filter set; maps 1:1 to the board's filter controls. */
export interface ViewFilters {
  status?: IssueStatus;
  priority?: IssuePriority;
  type?: IssueType;
  assigneeId?: string;
  labelId?: string;
  search?: string;
  /** Inclusive due-date window (ISO-8601); pairs with `dueAfter`/`dueBefore`. */
  dueAfter?: string;
  dueBefore?: string;
  /** Inclusive estimate window (story points). */
  estimateMin?: number;
  estimateMax?: number;
}

/** A saved view row as returned by the views endpoints. */
export interface SavedView {
  id: string;
  workspaceId: string;
  ownerId: string;
  name: string;
  filters: ViewFilters;
  shared: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateViewInput {
  name: string;
  shared?: boolean;
  filters?: ViewFilters;
}

export interface UpdateViewInput {
  name?: string;
  shared?: boolean;
  filters?: ViewFilters;
}

/** `GET /workspace/:ref/views` — own + shared views, name-sorted. */
export function fetchViews(workspaceRef: string): Promise<SavedView[]> {
  return apiFetch<SavedView[]>(`/workspace/${workspaceRef}/views`);
}

/** `POST /workspace/:ref/views` — creates a saved view. */
export function createView(
  workspaceRef: string,
  input: CreateViewInput,
): Promise<SavedView> {
  const parsed = createViewSchema.parse(input);
  return apiFetch<SavedView>(`/workspace/${workspaceRef}/views`, {
    method: "POST",
    body: JSON.stringify(parsed),
  });
}

/** `PATCH /workspace/:ref/views/:viewId` — updates a saved view. */
export function updateView(
  workspaceRef: string,
  viewId: string,
  input: UpdateViewInput,
): Promise<SavedView> {
  const parsed = updateViewSchema.parse(input);
  return apiFetch<SavedView>(`/workspace/${workspaceRef}/views/${viewId}`, {
    method: "PATCH",
    body: JSON.stringify(parsed),
  });
}

/** `DELETE /workspace/:ref/views/:viewId` — deletes a saved view. */
export function deleteView(
  workspaceRef: string,
  viewId: string,
): Promise<SavedView> {
  return apiFetch<SavedView>(`/workspace/${workspaceRef}/views/${viewId}`, {
    method: "DELETE",
  });
}