import { generateWorkspaceInviteSchema } from "@nimbus/types/schemas/workspace.js";
import { apiFetch } from "../../../lib/api";

/** An invite as returned by `GET /workspace/:ref/invites` (tokens never leave the server). */
export interface WorkspaceInvite {
  id: string;
  role: "admin" | "member";
  expiresAt: string;
  createdAt: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
}

/** The single-use result of `POST /workspace/:ref/invite`. */
export interface InviteTokenResult {
  inviteId: string;
  token: string;
}

/** Input to `POST /workspace/:ref/invite`, validated against the shared schema. */
export interface CreateWorkspaceInviteInput {
  role: "admin" | "member";
  expiresAt: string;
}

/** `GET /workspace/:ref/invites` — pending invites for the workspace. */
export function fetchWorkspaceInvites(
  workspaceRef: string,
): Promise<WorkspaceInvite[]> {
  return apiFetch<WorkspaceInvite[]>(`/workspace/${workspaceRef}/invites`);
}

/**
 * `POST /workspace/:ref/invite` — creates an invite and returns its token.
 * The token is returned exactly once; the server only stores its hash.
 */
export function createWorkspaceInvite(
  workspaceRef: string,
  input: CreateWorkspaceInviteInput,
): Promise<InviteTokenResult> {
  const parsed = generateWorkspaceInviteSchema.parse(input);
  return apiFetch<InviteTokenResult>(`/workspace/${workspaceRef}/invite`, {
    method: "POST",
    body: JSON.stringify(parsed),
  });
}

/** `DELETE /workspace/:ref/invites/:inviteId` — revokes a pending invite. */
export function revokeWorkspaceInvite(
  workspaceRef: string,
  inviteId: string,
): Promise<WorkspaceInvite> {
  return apiFetch<WorkspaceInvite>(
    `/workspace/${workspaceRef}/invites/${inviteId}`,
    { method: "DELETE" },
  );
}
