import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { WorkspaceMember } from "../api/members-api";
import { removeWorkspaceMember } from "../api/members-api";
import { workspaceQueryKeys } from "./query-keys";

interface RemoveMemberVariables {
  workspaceSlug: string;
  userId: string;
}

/**
 * Removes a member from a workspace: drops them from the members cache and
 * invalidates the workspace detail and list caches so the member count shown
 * on the detail page and dashboard stays accurate.
 */
export function useRemoveMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ workspaceSlug, userId }: RemoveMemberVariables) =>
      removeWorkspaceMember(workspaceSlug, userId),
    onSuccess: (deleted, { workspaceSlug }) => {
      queryClient.setQueryData<WorkspaceMember[]>(
        workspaceQueryKeys.members(workspaceSlug),
        (current) => current?.filter((member) => member.id !== deleted.userId),
      );
      queryClient.invalidateQueries({
        queryKey: workspaceQueryKeys.detail(workspaceSlug),
      });
      queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.list });
    },
  });
}
