import { useMutation, useQueryClient } from "@tanstack/react-query";
import { applyWorkspaceTemplate } from "../api/templates-api";
import { templateQueryKeys } from "./query-keys";

/**
 * Applies a template — creates an issue in the workspace's board. The board's
 * issue list is invalidated (the new issue also arrives via the realtime
 * `issue.created` event, so the refetch is mostly a safety net).
 */
export function useApplyTemplate(workspaceSlug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (templateId: string) =>
      applyWorkspaceTemplate(workspaceSlug, templateId),
    onSuccess: () => {
      // Prefix-matches every issues query for the workspace (list/detail/
      // activity). The new issue also arrives via the realtime
      // `issue.created` event, so the refetch is mostly a safety net.
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceSlug, "issues"],
      });
      queryClient.invalidateQueries({
        queryKey: templateQueryKeys.list(workspaceSlug),
      });
    },
  });
}