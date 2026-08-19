import type { WorkspaceRole } from "@nimbus/types/constants.js";
import { apiFetch } from "../../../lib/api";

/** A workspace member as returned by `GET /workspace/:ref/members`. */
export interface WorkspaceMember {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: WorkspaceRole;
  joinedAt: string;
}

/**
 * A `workspace_members` row as returned by the role-update, removal, and join
 * endpoints. Unlike `WorkspaceMember` it carries no joined user data — the
 * caller matches it back into the members list by `userId`.
 */
export interface WorkspaceMembershipRow {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: string;
}

/** `GET /workspace/:ref/members` — everyone in the workspace. */
export function fetchWorkspaceMembers(
  workspaceRef: string,
): Promise<WorkspaceMember[]> {
  return apiFetch<WorkspaceMember[]>(`/workspace/${workspaceRef}/members`);
}

/**
 * `PATCH /workspace/:ref/members/:userId/role` — changes a member's role.
 * Guards are enforced by the backend: the owner's role is immutable, the actor
 * must outrank the target, and only the owner may grant the admin role.
 */
export function updateMemberRole(
  workspaceRef: string,
  userId: string,
  role: "admin" | "member",
): Promise<WorkspaceMembershipRow> {
  return apiFetch<WorkspaceMembershipRow>(
    `/workspace/${workspaceRef}/members/${userId}/role`,
    {
      method: "PATCH",
      body: JSON.stringify({ role }),
    },
  );
}

/**
 * `DELETE /workspace/:ref/members/:userId` — removes a member from the
 * workspace. The backend rejects removing yourself or the owner, and requires
 * the actor to outrank the target.
 */
export function removeWorkspaceMember(
  workspaceRef: string,
  userId: string,
): Promise<WorkspaceMembershipRow> {
  return apiFetch<WorkspaceMembershipRow>(
    `/workspace/${workspaceRef}/members/${userId}`,
    { method: "DELETE" },
  );
}
