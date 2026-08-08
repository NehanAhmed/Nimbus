import { joinWorkspaceSchema } from "@nimbus/types/schemas/workspace.js";
import { apiFetch } from "../../../lib/api";
import type { WorkspaceMembershipRow } from "./members-api";

/** Input to `POST /workspace/join`, validated against the shared schema. */
export interface JoinWorkspaceInput {
  inviteId: string;
  token: string;
}

/**
 * `POST /workspace/join` — accepts an invite and joins the workspace with the
 * invite's role. Errors: 404 invite not found, 401 wrong invite code, 410
 * invite expired, 409 already a member.
 */
export function joinWorkspace(
  input: JoinWorkspaceInput,
): Promise<WorkspaceMembershipRow> {
  const parsed = joinWorkspaceSchema.parse(input);
  return apiFetch<WorkspaceMembershipRow>("/workspace/join", {
    method: "POST",
    body: JSON.stringify(parsed),
  });
}
