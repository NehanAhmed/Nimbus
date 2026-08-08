import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateIssueInput } from "../api/issues-api";
import { createIssue } from "../api/issues-api";

interface CreateIssueVariables extends CreateIssueInput {
  workspaceSlug: string;
}

/** Creates an issue and refreshes the workspace's issue caches. */
export function useCreateIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ workspaceSlug, ...input }: CreateIssueVariables) =>
      createIssue(workspaceSlug, input),
    onSuccess: (_issue, { workspaceSlug }) => {
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceSlug, "issues"],
      });
    },
  });
}
