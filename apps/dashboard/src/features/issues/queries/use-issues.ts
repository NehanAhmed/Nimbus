import { useInfiniteQuery } from "@tanstack/react-query";
import type { IssueFilters } from "../api/issues-api";
import { fetchIssues } from "../api/issues-api";
import { issueQueryKeys } from "./query-keys";

export const ISSUE_PAGE_SIZE = 50;

/** A filter set that is safe to cache on: pagination is handled per-page. */
export type IssueCacheFilters = Omit<IssueFilters, "limit" | "offset">;

/**
 * `useInfiniteQuery` wrapper for a workspace's issue list. Server-side
 * filters (status, priority, assignee, label, search) are part of the cache
 * key; pages are appended via offset pagination with `fetchNextPage`.
 */
export function useIssues(
  workspaceSlug: string | undefined,
  filters: IssueCacheFilters = {},
) {
  return useInfiniteQuery({
    queryKey: issueQueryKeys.list(workspaceSlug ?? "", filters),
    queryFn: ({ pageParam }) =>
      fetchIssues(workspaceSlug!, {
        ...filters,
        limit: ISSUE_PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const nextOffset = lastPage.offset + lastPage.items.length;
      return nextOffset < lastPage.total ? nextOffset : undefined;
    },
    enabled: Boolean(workspaceSlug),
  });
}
