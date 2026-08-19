import type { WorkspaceAuditAction } from "../constants.js";

/** A single workspace-scoped audit entry as returned by `GET /workspace/:ref/audit`. */
export type WorkspaceAuditEntry = {
  id: string;
  action: WorkspaceAuditAction;
  meta: Record<string, unknown> | null;
  createdAt: Date;
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
};

export type WorkspaceAuditListResponse = {
  items: WorkspaceAuditEntry[];
  total: number;
  limit: number;
  offset: number;
};
