import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createWorkspaceTemplate } from "../api/templates-api";
import { templateQueryKeys } from "./query-keys";

/** Creates a template; invalidates the workspace's template list. */
export function useCreateTemplate(workspaceSlug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: Parameters<typeof createWorkspaceTemplate>[1]) =>
      createWorkspaceTemplate(workspaceSlug, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: templateQueryKeys.list(workspaceSlug),
      });
    },
  });
}