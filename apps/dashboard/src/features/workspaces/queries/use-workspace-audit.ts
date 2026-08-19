import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchWorkspaceAudit } from "../api/audit-api";
import { workspaceQueryKeys } from "./query-keys";

const AUDIT_PAGE_SIZE = 50;

/**
 * `useInfiniteQuery` wrapper for a workspace's audit trail (admins/owners
 * only). Pages are fetched newest-first via offset pagination;
 * `fetchNextPage` continues until the total is reached.
 */
export function useWorkspaceAudit(workspaceSlug: string | undefined) {
  return useInfiniteQuery({
    queryKey: workspaceQueryKeys.audit(workspaceSlug ?? ""),
    queryFn: ({ pageParam }) =>
      fetchWorkspaceAudit(workspaceSlug!, {
        limit: AUDIT_PAGE_SIZE,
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
