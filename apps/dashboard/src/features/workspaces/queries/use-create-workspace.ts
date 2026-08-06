import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { WorkspaceDetail } from "../api/workspaces-api";
import { createWorkspace } from "../api/workspaces-api";
import { workspaceQueryKeys } from "./query-keys";

/**
 * Creates a workspace and seeds both the list and detail caches so the new
 * workspace appears in the sidebar and on its detail page without refetching.
 */
export function useCreateWorkspace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createWorkspace,
    onSuccess: (workspace) => {
      queryClient.setQueryData<WorkspaceDetail>(
        workspaceQueryKeys.detail(workspace.slug),
        {
          ...workspace,
          memberCount: 1,
          role: "owner",
        },
      );
      queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.list });
    },
  });
}
