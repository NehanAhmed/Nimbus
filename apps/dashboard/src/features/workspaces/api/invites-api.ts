import { generateWorkspaceInviteSchema } from "@nimbus/types/schemas/workspace.js";
import { apiFetch } from "../../../lib/api";

/** An invite as returned by `GET /workspace/:ref/invites` (tokens never leave the server). */
export interface WorkspaceInvite {
  id: string;
  role: "admin" | "member";
  expiresAt: string;
  createdAt: string;
  /** Set for email invites — the invited address. */
  email: string | null;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
}

/** The single-use result of `POST /workspace/:ref/invite` for a share link. */
export interface InviteTokenResult {
  inviteId: string;
  token: string;
}

/**
 * The result of `POST /workspace/:ref/invite` for an email invite. The token
 * lives only in the email, so there is nothing to copy; `needsAccount` tells
 * the dialog whether the recipient got the accept-invite (new account) or
 * join (existing account) flow.
 */
export interface InviteEmailResult {
  inviteId: string;
  email: string;
  needsAccount: boolean;
}

/** Input to `POST /workspace/:ref/invite`, validated against the shared schema. */
export interface CreateWorkspaceInviteInput {
  role: "admin" | "member";
  expiresAt: string;
  /** When set, the invite is emailed instead of returned as a shareable link. */
  email?: string;
}

/** `GET /workspace/:ref/invites` — pending invites for the workspace. */
export function fetchWorkspaceInvites(
  workspaceRef: string,
): Promise<WorkspaceInvite[]> {
  return apiFetch<WorkspaceInvite[]>(`/workspace/${workspaceRef}/invites`);
}

/**
 * `POST /workspace/:ref/invite` — creates an invite. With `email` the server
 * provisions the recipient account (if needed) and emails the link, returning
 * an `InviteEmailResult`; without it, the share-link `InviteTokenResult` is
 * returned exactly once (the server only stores the token's hash).
 */
export function createWorkspaceInvite(
  workspaceRef: string,
  input: CreateWorkspaceInviteInput,
): Promise<InviteTokenResult | InviteEmailResult> {
  const parsed = generateWorkspaceInviteSchema.parse(input);
  return apiFetch<InviteTokenResult | InviteEmailResult>(
    `/workspace/${workspaceRef}/invite`,
    {
      method: "POST",
      body: JSON.stringify(parsed),
    },
  );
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