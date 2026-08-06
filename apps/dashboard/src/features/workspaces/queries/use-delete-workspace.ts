import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { WorkspaceSummary } from "../api/workspaces-api";
import { deleteWorkspace } from "../api/workspaces-api";
import { workspaceQueryKeys } from "./query-keys";

/**
 * Deletes a workspace: removes it from the list cache (matched by the id from
 * the response) and clears its detail cache so a stale snapshot cannot be
 * served from memory afterwards.
 */
export function useDeleteWorkspace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteWorkspace,
    onSuccess: (workspace) => {
      queryClient.setQueryData<WorkspaceSummary[]>(
        workspaceQueryKeys.list,
        (current) =>
          current?.filter((item) => item.id !== workspace.id) ?? [],
      );
      queryClient.removeQueries({
        queryKey: workspaceQueryKeys.detail(workspace.slug),
      });
    },
  });
}
