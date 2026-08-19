import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteWorkspaceTemplate } from "../api/templates-api";
import { templateQueryKeys } from "./query-keys";

/** Deletes a template; invalidates the workspace's template list. */
export function useDeleteTemplate(workspaceSlug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (templateId: string) =>
      deleteWorkspaceTemplate(workspaceSlug, templateId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: templateQueryKeys.list(workspaceSlug),
      });
    },
  });
}