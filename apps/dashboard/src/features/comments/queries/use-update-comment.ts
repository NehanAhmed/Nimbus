import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { InfiniteData } from "@tanstack/react-query";
import type {
  IssueComment,
  UpdateCommentInput,
} from "../api/comments-api";
import { updateIssueComment } from "../api/comments-api";
import type { Paginated } from "../../issues/api/issues-api";
import { commentQueryKeys } from "./query-keys";

interface UpdateCommentVariables extends UpdateCommentInput {
  workspaceSlug: string;
  issueId: string;
  commentId: string;
}

type CommentListCache = InfiniteData<Paginated<IssueComment>>;

/**
 * Updates a comment and patches the thread cache in place so the new body and
 * `updatedAt` show without a refetch.
 */
export function useUpdateComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workspaceSlug,
      issueId,
      commentId,
      body,
    }: UpdateCommentVariables) =>
      updateIssueComment(workspaceSlug, issueId, commentId, { body }),
    onSuccess: (updated, { workspaceSlug, issueId }) => {
      const key = commentQueryKeys.list(workspaceSlug, issueId);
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
                items: page.items.map((comment) =>
                  comment.id === updated.id
                    ? {
                        ...comment,
                        body: updated.body,
                        updatedAt: updated.updatedAt,
                      }
                    : comment,
                ),
              })),
            };
          },
        );
      }
    },
  });
}