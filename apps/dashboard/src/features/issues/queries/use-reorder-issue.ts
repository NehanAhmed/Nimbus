import { useCallback, useRef } from "react";
import {
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { toast } from "sonner";
import type { IssueStatus } from "@nimbus/types/constants.js";
import { ApiError } from "../../../lib/api";
import type {
  IssueSummary,
  Paginated,
  ReorderIssuesInput,
} from "../api/issues-api";
import { reorderIssues } from "../api/issues-api";

type IssueListCache = InfiniteData<Paginated<IssueSummary>>;

interface ReorderIssueContext {
  /** Snapshot of every list cache touched by the optimistic reorder. */
  previous: [readonly unknown[], IssueListCache | undefined][];
}

/**
 * Guards an updater against non-list caches that share the key prefix.
 * Detail caches are plain objects (no `.pages`); activity caches are infinite
 * queries but their entries carry no `status`/`title`, so they fail the shape
 * check too.
 */
function isIssueListCache(value: unknown): value is IssueListCache {
  if (
    typeof value !== "object" ||
    value === null ||
    !Array.isArray((value as IssueListCache).pages)
  ) {
    return false;
  }
  const firstItem = (value as IssueListCache).pages[0]?.items?.[0];
  return (
    typeof firstItem === "object" &&
    firstItem !== null &&
    "status" in firstItem &&
    "title" in firstItem
  );
}

/**
 * Rewrites a list cache so issues in the reordered column follow `orderedIds`
 * (any issue listed is also moved into the column's `status`). Issues omitted
 * from the request but already in the column keep the tail, matching the
 * server's merge; issues in other columns keep their relative order. The whole
 * array is re-sliced into pages of the original `limit`.
 */
function reorderCachePages(
  cache: IssueListCache,
  status: IssueStatus,
  orderedIds: string[],
): IssueListCache {
  const limit = cache.pages[0]?.limit ?? 50;
  const items = cache.pages.flatMap((page) => page.items);
  const byId = new Map(items.map((item) => [item.id, item]));
  const wanted = new Set(orderedIds);

  const head = orderedIds
    .map((id) => byId.get(id))
    .filter((item): item is IssueSummary => item !== undefined)
    .map((item) => (item.status === status ? item : { ...item, status }));

  const tail = items.filter(
    (item) => item.status === status && !wanted.has(item.id),
  );

  const rest = items.filter(
    (item) => item.status !== status && !wanted.has(item.id),
  );

  const finalItems = [...rest, ...head, ...tail];
  const total = cache.pages[0]?.total ?? finalItems.length;
  const pages: Paginated<IssueSummary>[] = [];
  for (let i = 0; i < finalItems.length; i += limit) {
    pages.push({
      items: finalItems.slice(i, i + limit),
      total,
      limit,
      offset: i,
    });
  }
  return { ...cache, pages };
}

function reorderErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "You don't have permission to reorder issues.";
    }
    if (error.status === 404) {
      return "One of these issues no longer exists.";
    }
    if (error.status === 429) {
      return "Too many requests. Please try again in a minute.";
    }
  }
  return "Couldn't save the new order. It's back where it was.";
}

/**
 * Persists one column's ordering with an optimistic cache update: the cached
 * list pages are reordered (and the dragged issue's `status` patched) at once,
 * rolled back to the snapshot on failure, and reconciled against the server on
 * settle. A single call handles both cross-column moves and intra-column
 * reorders, mirroring the atomic backend reorder.
 */
export function useReorderIssue() {
  const queryClient = useQueryClient();
  const pendingRef = useRef<Set<string>>(new Set());

  const mutation = useMutation({
    mutationFn: ({ workspaceSlug, status, issueIds }: ReorderIssuesInput & { workspaceSlug: string }) =>
      reorderIssues(workspaceSlug, { status, issueIds }),
    onMutate: async ({
      workspaceSlug,
      status,
      issueIds,
    }: ReorderIssuesInput & { workspaceSlug: string }) => {
      const queryKey = ["workspaces", workspaceSlug, "issues"];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueriesData<IssueListCache>({ queryKey });
      queryClient.setQueriesData<IssueListCache>({ queryKey }, (old) =>
        isIssueListCache(old) ? reorderCachePages(old, status, issueIds) : old,
      );
      for (const issueId of issueIds) pendingRef.current.add(issueId);
      return { previous } satisfies ReorderIssueContext;
    },
    onError: (error, _variables, context) => {
      // Restore the full snapshot so a failed reorder can't leave a column in
      // a half-applied order.
      for (const [queryKey, data] of context?.previous ?? []) {
        queryClient.setQueryData(queryKey, data);
      }
      toast.error(reorderErrorMessage(error));
    },
    onSettled: (_data, _error, { workspaceSlug, issueIds }) => {
      for (const issueId of issueIds) pendingRef.current.delete(issueId);
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceSlug, "issues"],
      });
    },
  });

  /** Whether a reorder for `issueId` is still in flight (blocks re-dropping it). */
  const isMoving = useCallback(
    (issueId: string) => pendingRef.current.has(issueId),
    [],
  );

  return { ...mutation, isMoving };
}