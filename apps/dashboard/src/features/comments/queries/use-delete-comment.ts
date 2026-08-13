import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InfiniteData } from "@tanstack/react-query";
import type { IssueComment } from "../api/comments-api";
import { deleteIssueComment } from "../api/comments-api";
import type { Paginated } from "../../issues/api/issues-api";
import { commentQueryKeys } from "./query-keys";

interface DeleteCommentVariables {
  workspaceSlug: string;
  issueId: string;
  commentId: string;
}

type CommentListCache = InfiniteData<Paginated<IssueComment>>;

/**
 * Deletes a comment and removes it from the thread cache. The API returns
 * `deletedCommentIds` (the comment plus its collapsed replies), so the whole
 * branch disappears at once from every loaded page.
 */
export function useDeleteComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ workspaceSlug, issueId, commentId }: DeleteCommentVariables) =>
      deleteIssueComment(workspaceSlug, issueId, commentId),
    onSuccess: (deleted, { workspaceSlug, issueId }) => {
      const key = commentQueryKeys.list(workspaceSlug, issueId);
      const removed = new Set(deleted.deletedCommentIds);
      const cache = queryClient.getQueryCache();
      for (const query of cache.findAll({ queryKey: key })) {
        queryClient.setQueryData<CommentListCache>(
          query.queryKey,
          (old): CommentListCache | undefined => {
            if (!old || !Array.isArray(old.pages)) return old;
            return {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                items: page.items.filter((comment) => !removed.has(comment.id)),
              })),
            };
          },
        );
      }
    },
  });
}