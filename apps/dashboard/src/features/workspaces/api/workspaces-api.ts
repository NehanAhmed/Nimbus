import type { WorkspaceRole } from "@nimbus/types/constants.js";
import { apiFetch } from "../../../lib/api";

/** A workspace as returned by `GET /workspace/`. */
export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  role: WorkspaceRole;
  joinedAt: string;
}

/** A full workspace row as returned by the create/update/delete endpoints. */
export interface WorkspaceRow {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

/** A workspace as returned by `GET /workspace/:workspaceRef`. */
export interface WorkspaceDetail extends WorkspaceRow {
  memberCount: number;
  role: WorkspaceRole;
}

/** `GET /workspace/` — workspaces the current user belongs to. */
export function fetchWorkspaces(): Promise<WorkspaceSummary[]> {
  return apiFetch<WorkspaceSummary[]>("/workspace/");
}

/**
 * `GET /workspace/:workspaceRef` — a single workspace plus its member count and
 * the caller's role. `workspaceRef` accepts the workspace UUID or slug.
 */
export function fetchWorkspace(workspaceRef: string): Promise<WorkspaceDetail> {
  return apiFetch<WorkspaceDetail>(`/workspace/${workspaceRef}`);
}

/**
 * `POST /workspace/` — creates a workspace owned by the current user.
 * Rejects with a 409 `ApiError` if the name is already taken.
 */
export function createWorkspace(name: string): Promise<WorkspaceRow> {
  return apiFetch<WorkspaceRow>("/workspace/", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

/**
 * `PUT /workspace/:workspaceRef` — renames a workspace. Requires the admin
 * role. `workspaceRef` accepts the workspace UUID or slug. Rejects with a
 * 409 `ApiError` if the name is already taken.
 */
export function updateWorkspaceName(
  workspaceRef: string,
  name: string,
): Promise<WorkspaceRow> {
  return apiFetch<WorkspaceRow>(`/workspace/${workspaceRef}`, {
    method: "PUT",
    body: JSON.stringify({ name }),
  });
}

/**
 * `DELETE /workspace/:workspaceRef` — permanently deletes a workspace and all
 * of its data. Requires the owner role. `workspaceRef` accepts the workspace
 * UUID or slug.
 */
export function deleteWorkspace(workspaceRef: string): Promise<WorkspaceRow> {
  return apiFetch<WorkspaceRow>(`/workspace/${workspaceRef}`, {
    method: "DELETE",
  });
}
