import type { WorkspaceRole } from "@nimbus/types/constants.js";

const ROLE_WEIGHTS: Record<WorkspaceRole, number> = {
  member: 1,
  admin: 2,
  owner: 3,
};

export const hasRole = (
  userRole: WorkspaceRole,
  requiredRole: WorkspaceRole,
): boolean => ROLE_WEIGHTS[userRole] >= ROLE_WEIGHTS[requiredRole];

export const outranks = (
  userRole: WorkspaceRole,
  otherRole: WorkspaceRole,
): boolean => ROLE_WEIGHTS[userRole] > ROLE_WEIGHTS[otherRole];
