import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateWorkspaceTemplate } from "../api/templates-api";
import { templateQueryKeys } from "./query-keys";

/** Updates a template; invalidates the workspace's template list. */
export function useUpdateTemplate(workspaceSlug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      templateId,
      input,
    }: {
      templateId: string;
      input: Parameters<typeof updateWorkspaceTemplate>[2];
    }) => updateWorkspaceTemplate(workspaceSlug, templateId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: templateQueryKeys.list(workspaceSlug),
      });
    },
  });
}