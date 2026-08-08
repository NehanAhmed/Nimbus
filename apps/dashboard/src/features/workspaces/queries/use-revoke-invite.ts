import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { WorkspaceInvite } from "../api/invites-api";
import { revokeWorkspaceInvite } from "../api/invites-api";
import { workspaceQueryKeys } from "./query-keys";

interface RevokeInviteVariables {
  workspaceSlug: string;
  inviteId: string;
}

/**
 * Revokes a pending invite and removes it from the invites cache so the link
 * immediately stops being offered to copy.
 */
export function useRevokeInvite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ workspaceSlug, inviteId }: RevokeInviteVariables) =>
      revokeWorkspaceInvite(workspaceSlug, inviteId),
    onSuccess: (_deleted, { workspaceSlug }) => {
      queryClient.setQueryData<WorkspaceInvite[]>(
        workspaceQueryKeys.invites(workspaceSlug),
        (current) =>
          current?.filter((invite) => invite.id !== _deleted.id),
      );
    },
  });
}
