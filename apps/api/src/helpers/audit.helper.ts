import type { WorkspaceAuditAction } from "@nimbus/types/constants.js";
import { db } from "../db/index.js";
import { workspaceAuditLog } from "../db/schema.js";

/**
 * Writes a workspace-scoped audit entry. Best-effort by design: audit logging
 * must never take down the primary operation it records, so failures are
 * logged and swallowed. The neon-http driver has no transactions, so the
 * insert cannot share the caller's write — call this only *after* the action
 * it records has already succeeded.
 */
export const logWorkspaceAudit = async ({
  workspaceId,
  actorId,
  action,
  meta,
}: {
  workspaceId: string;
  actorId: string;
  action: WorkspaceAuditAction;
  meta?: Record<string, unknown>;
}): Promise<void> => {
  try {
    await db.insert(workspaceAuditLog).values({
      workspaceId,
      userId: actorId,
      action,
      meta,
    });
  } catch (error) {
    console.error("Failed to write workspace audit entry:", error);
  }
};
