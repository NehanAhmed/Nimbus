import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteIssue } from "../api/issues-api";

interface DeleteIssueVariables {
  workspaceSlug: string;
  issueId: string;
}

/**
 * Deletes an issue and refreshes the workspace's issue caches so the board
 * and any cached detail views drop it.
 */
export function useDeleteIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ workspaceSlug, issueId }: DeleteIssueVariables) =>
      deleteIssue(workspaceSlug, issueId),
    onSuccess: (_issue, { workspaceSlug }) => {
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceSlug, "issues"],
      });
    },
  });
}
