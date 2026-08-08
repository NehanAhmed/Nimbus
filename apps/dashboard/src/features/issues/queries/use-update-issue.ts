import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateIssueInput } from "../api/issues-api";
import { updateIssue } from "../api/issues-api";

interface UpdateIssueVariables extends UpdateIssueInput {
  workspaceSlug: string;
  issueId: string;
}

/**
 * Updates an issue and refreshes every issue cache for the workspace. The
 * board and detail views refetch, so label/status/assignee changes land
 * everywhere at once.
 */
export function useUpdateIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ workspaceSlug, issueId, ...input }: UpdateIssueVariables) =>
      updateIssue(workspaceSlug, issueId, input),
    onSuccess: (_issue, { workspaceSlug }) => {
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceSlug, "issues"],
      });
    },
  });
}
