import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { WorkspaceDetail, WorkspaceSummary } from "../api/workspaces-api";
import { updateWorkspaceName } from "../api/workspaces-api";
import { workspaceQueryKeys } from "./query-keys";

interface UpdateWorkspaceVariables {
  workspaceSlug: string;
  name: string;
}

/**
 * Renames a workspace and applies the change to the list cache (matched by the
 * workspace id from the response). The detail cache is keyed by slug, which
 * changes on rename, so the entry is moved from the old slug key to the new
 * one, preserving the member count and role when it was already cached.
 */
export function useUpdateWorkspace() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ workspaceSlug, name }: UpdateWorkspaceVariables) =>
      updateWorkspaceName(workspaceSlug, name),
    onSuccess: (workspace, { workspaceSlug }) => {
      queryClient.setQueryData<WorkspaceSummary[]>(
        workspaceQueryKeys.list,
        (current) =>
          current?.map((item) =>
            item.id === workspace.id
              ? { ...item, name: workspace.name, slug: workspace.slug }
              : item,
          ),
      );

      const detail = queryClient.getQueryData<WorkspaceDetail>(
        workspaceQueryKeys.detail(workspaceSlug),
      );
      queryClient.removeQueries({
        queryKey: workspaceQueryKeys.detail(workspaceSlug),
      });
      if (detail) {
        queryClient.setQueryData<WorkspaceDetail>(
          workspaceQueryKeys.detail(workspace.slug),
          { ...detail, name: workspace.name, slug: workspace.slug },
        );
      }
    },
  });
}
