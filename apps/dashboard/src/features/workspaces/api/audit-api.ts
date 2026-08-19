import type { WorkspaceAuditAction } from "@nimbus/types/constants.js";
import { apiFetch } from "../../../lib/api";

/** A workspace-scoped audit entry as returned by `GET /workspace/:ref/audit`. */
export interface WorkspaceAuditEntry {
  id: string;
  action: WorkspaceAuditAction;
  meta: Record<string, unknown> | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
}

export interface WorkspaceAuditListResponse {
  items: WorkspaceAuditEntry[];
  total: number;
  limit: number;
  offset: number;
}

/**
 * `GET /workspace/:ref/audit` — paginated, admin-gated workspace audit trail.
 * `workspaceRef` may be the workspace slug or its UUID.
 */
export function fetchWorkspaceAudit(
  workspaceRef: string,
  params: { limit: number; offset: number },
) {
  const search = new URLSearchParams({
    limit: String(params.limit),
    offset: String(params.offset),
  });
  return apiFetch<WorkspaceAuditListResponse>(
    `/workspace/${workspaceRef}/audit?${search.toString()}`,
  );
}
