import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchIssueActivity } from "../api/issues-api";
import { issueQueryKeys } from "./query-keys";

const ACTIVITY_PAGE_SIZE = 50;

/**
 * `useInfiniteQuery` wrapper for an issue's activity feed. Pages are fetched
 * newest-first via offset pagination; `fetchNextPage` continues until the
 * total is reached.
 */
export function useIssueActivity(
  workspaceSlug: string | undefined,
  issueId: string | undefined,
) {
  return useInfiniteQuery({
    queryKey: issueQueryKeys.activity(workspaceSlug ?? "", issueId ?? ""),
    queryFn: ({ pageParam }) =>
      fetchIssueActivity(workspaceSlug!, issueId!, {
        limit: ACTIVITY_PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const nextOffset = lastPage.offset + lastPage.items.length;
      return nextOffset < lastPage.total ? nextOffset : undefined;
    },
    enabled: Boolean(workspaceSlug && issueId),
  });
}
