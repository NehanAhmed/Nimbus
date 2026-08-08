import { useCallback, useRef } from "react";
import {
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { toast } from "sonner";
import type { IssueStatus } from "@nimbus/types/constants.js";
import { ApiError } from "../../../lib/api";
import type { IssueSummary, Paginated } from "../api/issues-api";
import { updateIssue } from "../api/issues-api";

type IssueListCache = InfiniteData<Paginated<IssueSummary>>;

interface MoveIssueVariables {
  workspaceSlug: string;
  issueId: string;
  status: IssueStatus;
}

interface MoveIssueContext {
  /** The issue's status before the optimistic update, for per-issue rollback. */
  originalStatus: IssueStatus | undefined;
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

/** Finds the pre-move status of an issue across the snapshotted list caches. */
function findOriginalStatus(
  previous: [readonly unknown[], IssueListCache | undefined][],
  issueId: string,
): IssueStatus | undefined {
  for (const [, data] of previous) {
    if (!data) continue;
    for (const page of data.pages) {
      const issue = page.items.find((item) => item.id === issueId);
      if (issue) return issue.status;
    }
  }
  return undefined;
}

function moveIssueErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "You don't have permission to move issues.";
    }
    if (error.status === 404) {
      return "This issue no longer exists.";
    }
    if (error.status === 429) {
      return "Too many requests. Please try again in a minute.";
    }
  }
  return "Couldn't move the issue. It's back where it was.";
}

/**
 * Moves an issue between columns with an optimistic cache update: the cached
 * list pages are patched immediately, rolled back on failure, and reconciled
 * against the server on settle. Only the issue's `status` changes; ordering
 * within a column is not persisted by the API.
 */
export function useMoveIssue() {
  const queryClient = useQueryClient();
  const pendingRef = useRef<Set<string>>(new Set());

  const mutation = useMutation({
    mutationFn: ({ workspaceSlug, issueId, status }: MoveIssueVariables) =>
      updateIssue(workspaceSlug, issueId, { status }),
    onMutate: async ({ workspaceSlug, issueId, status }: MoveIssueVariables) => {
      const queryKey = ["workspaces", workspaceSlug, "issues"];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueriesData<IssueListCache>({ queryKey });
      const originalStatus = findOriginalStatus(previous, issueId);
      queryClient.setQueriesData<IssueListCache>({ queryKey }, (old) => {
        if (!isIssueListCache(old)) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            items: page.items.map((issue) =>
              issue.id === issueId ? { ...issue, status } : issue,
            ),
          })),
        };
      });
      pendingRef.current.add(issueId);
      return { originalStatus } satisfies MoveIssueContext;
    },
    onError: (error, { workspaceSlug, issueId }, context) => {
      // Roll back only this issue (not a wholesale snapshot) so a concurrent
      // optimistic move for another issue isn't reverted by this failure.
      const originalStatus = context?.originalStatus;
      if (originalStatus) {
        queryClient.setQueriesData<IssueListCache>(
          { queryKey: ["workspaces", workspaceSlug, "issues"] },
          (old) => {
            if (!isIssueListCache(old)) return old;
            return {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                items: page.items.map((issue) =>
                  issue.id === issueId ? { ...issue, status: originalStatus } : issue,
                ),
              })),
            };
          },
        );
      }
      toast.error(moveIssueErrorMessage(error));
    },
    onSuccess: (_data, { status }) => {
      toast.success(`Moved to ${status.replace("_", " ")}.`);
    },
    onSettled: (_data, _error, { workspaceSlug, issueId }) => {
      pendingRef.current.delete(issueId);
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceSlug, "issues"],
      });
    },
  });

  /** Whether a move for `issueId` is still in flight (blocks re-dropping it). */
  const isMoving = useCallback(
    (issueId: string) => pendingRef.current.has(issueId),
    [],
  );

  return { ...mutation, isMoving };
}
