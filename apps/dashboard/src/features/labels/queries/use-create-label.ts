import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateLabelInput } from "../api/labels-api";
import { createWorkspaceLabel } from "../api/labels-api";
import { labelQueryKeys } from "./query-keys";

interface CreateLabelVariables extends CreateLabelInput {
  workspaceSlug: string;
}

/**
 * Creates a label and refreshes the workspace label cache so it appears in
 * every picker immediately.
 */
export function useCreateLabel() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workspaceSlug,
      name,
      color,
    }: CreateLabelVariables) =>
      createWorkspaceLabel(workspaceSlug, { name, color }),
    onSuccess: (_label, { workspaceSlug }) => {
      queryClient.invalidateQueries({
        queryKey: labelQueryKeys.list(workspaceSlug),
      });
    },
  });
}
