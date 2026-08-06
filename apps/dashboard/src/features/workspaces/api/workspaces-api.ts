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

/** `GET /workspace/` — workspaces the current user belongs to. */
export function fetchWorkspaces(): Promise<WorkspaceSummary[]> {
  return apiFetch<WorkspaceSummary[]>("/workspace/");
}
