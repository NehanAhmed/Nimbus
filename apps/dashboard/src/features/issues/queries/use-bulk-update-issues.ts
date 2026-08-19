import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "../../../lib/api";
import type {
  BulkIssueAction,
  BulkIssuesResult,
} from "../api/issues-api";
import { bulkUpdateIssues } from "../api/issues-api";

interface BulkUpdateVariables {
  workspaceSlug: string;
  issueIds: string[];
  action: BulkIssueAction;
}

function bulkErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "Only admins and owners can update multiple issues.";
    }
    if (error.status === 429) {
      return "Too many requests. Please try again in a minute.";
    }
  }
  return "Couldn't update the selected issues. Please try again.";
}

/**
 * Applies a bulk action (delete / assign / status / priority / labels /
 * sprint) to a set of issues and refreshes the workspace's issue caches.
 * The board columns and any cached detail views reconcile via the realtime
 * events the API publishes.
 */
export function useBulkUpdateIssues() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workspaceSlug,
      issueIds,
      action,
    }: BulkUpdateVariables) =>
      bulkUpdateIssues(workspaceSlug, { issueIds, action }),
    onSuccess: (result: BulkIssuesResult) => {
      const count = "deleted" in result ? result.deleted : result.updated;
      const noun = count === 1 ? "issue" : "issues";
      if ("deleted" in result) {
        toast.success(`Deleted ${count} ${noun}.`);
      } else {
        toast.success(`Updated ${count} ${noun}.`);
      }
    },
    onError: (error) => {
      toast.error(bulkErrorMessage(error));
    },
    onSettled: (_data, _error, { workspaceSlug }) => {
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceSlug, "issues"],
      });
    },
  });
}
