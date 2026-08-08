import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { WorkspaceLabel } from "../api/labels-api";
import { deleteWorkspaceLabel } from "../api/labels-api";
import { labelQueryKeys } from "./query-keys";

interface DeleteLabelVariables {
  workspaceSlug: string;
  labelId: string;
}

/**
 * Deletes a label and drops it from the label list cache. Issue caches are
 * invalidated too — their `labels` arrays referenced the deleted label.
 */
export function useDeleteLabel() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ workspaceSlug, labelId }: DeleteLabelVariables) =>
      deleteWorkspaceLabel(workspaceSlug, labelId),
    onSuccess: (deleted, { workspaceSlug }) => {
      queryClient.setQueryData<WorkspaceLabel[]>(
        labelQueryKeys.list(workspaceSlug),
        (current) => current?.filter((label) => label.id !== deleted.id),
      );
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceSlug, "issues"],
      });
    },
  });
}
