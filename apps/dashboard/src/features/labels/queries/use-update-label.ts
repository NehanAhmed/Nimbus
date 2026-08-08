import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateLabelInput, WorkspaceLabel } from "../api/labels-api";
import { updateWorkspaceLabel } from "../api/labels-api";
import { labelQueryKeys } from "./query-keys";

interface UpdateLabelVariables extends UpdateLabelInput {
  workspaceSlug: string;
  labelId: string;
}

/**
 * Updates a label and applies the change to the label list cache in place so
 * pickers (board filters, issue dialogs) reflect it without a refetch.
 */
export function useUpdateLabel() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workspaceSlug,
      labelId,
      name,
      color,
    }: UpdateLabelVariables) =>
      updateWorkspaceLabel(workspaceSlug, labelId, { name, color }),
    onSuccess: (updated, { workspaceSlug }) => {
      queryClient.setQueryData<WorkspaceLabel[]>(
        labelQueryKeys.list(workspaceSlug),
        (current) =>
          current?.map((label) =>
            label.id === updated.id ? { ...label, ...updated } : label,
          ),
      );
    },
  });
}
