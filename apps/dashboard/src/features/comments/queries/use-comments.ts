import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchIssueComments } from "../api/comments-api";
import { commentQueryKeys } from "./query-keys";

const COMMENT_PAGE_SIZE = 50;

/**
 * `useInfiniteQuery` wrapper for an issue's comment thread. Pages are fetched
 * oldest-first via offset pagination; `fetchNextPage` continues until the
 * total is reached (mirrors the activity feed's paging model).
 */
export function useComments(
  workspaceSlug: string | undefined,
  issueId: string | undefined,
) {
  return useInfiniteQuery({
    queryKey: commentQueryKeys.list(workspaceSlug ?? "", issueId ?? ""),
    queryFn: ({ pageParam }) =>
      fetchIssueComments(workspaceSlug!, issueId!, {
        limit: COMMENT_PAGE_SIZE,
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