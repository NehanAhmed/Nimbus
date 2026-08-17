import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addSelfAsWatcher,
  fetchIssueWatchers,
  removeSelfAsWatcher,
} from "../api/watchers-api";
import { watcherQueryKeys } from "./query-keys";

/**
 * Watchers for an issue: the list of watching members plus whether the current
 * member is watching (the API returns both in one call).
 */
export function useIssueWatchers(
  workspaceSlug: string | undefined,
  issueId: string | undefined,
) {
  return useQuery({
    queryKey: watcherQueryKeys.list(workspaceSlug ?? "", issueId ?? ""),
    queryFn: () => fetchIssueWatchers(workspaceSlug!, issueId!),
    enabled: Boolean(workspaceSlug && issueId),
  });
}

/**
 * Toggles the current member's watch state and optimistically flips the cached
 * `watching` flag; the watcher list is refetched to reconcile member names.
 */
export function useToggleIssueWatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workspaceSlug,
      issueId,
      currentlyWatching,
    }: {
      workspaceSlug: string;
      issueId: string;
      currentlyWatching: boolean;
    }): Promise<{ watching: boolean }> =>
      currentlyWatching
        ? removeSelfAsWatcher(workspaceSlug, issueId)
        : addSelfAsWatcher(workspaceSlug, issueId),
    onMutate: async ({ workspaceSlug, issueId, currentlyWatching }) => {
      const key = watcherQueryKeys.list(workspaceSlug, issueId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      queryClient.setQueryData(key, (old: { items: unknown[]; watching: boolean } | undefined) =>
        old ? { ...old, watching: !currentlyWatching } : old,
      );
      return { previous };
    },
    onError: (_error, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          watcherQueryKeys.list(variables.workspaceSlug, variables.issueId),
          context.previous,
        );
      }
    },
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({
        queryKey: watcherQueryKeys.list(variables.workspaceSlug, variables.issueId),
      });
    },
  });
}