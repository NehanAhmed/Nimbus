import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateWorkspaceInviteInput } from "../api/invites-api";
import { createWorkspaceInvite } from "../api/invites-api";
import { workspaceQueryKeys } from "./query-keys";

interface CreateInviteVariables extends CreateWorkspaceInviteInput {
  workspaceSlug: string;
}

/**
 * Creates an invite and refreshes the invites cache so the new link shows up
 * in the list. The single-use token is only available to the caller via the
 * mutation result, so it is surfaced by the dialog, not cached.
 */
export function useCreateInvite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ workspaceSlug, role, expiresAt }: CreateInviteVariables) =>
      createWorkspaceInvite(workspaceSlug, { role, expiresAt }),
    onSuccess: (_result, { workspaceSlug }) => {
      queryClient.invalidateQueries({
        queryKey: workspaceQueryKeys.invites(workspaceSlug),
      });
    },
  });
}
