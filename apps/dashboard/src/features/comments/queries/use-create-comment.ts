import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateCommentInput } from "../api/comments-api";
import { createIssueComment } from "../api/comments-api";
import { commentQueryKeys } from "./query-keys";

interface CreateCommentVariables extends CreateCommentInput {
  workspaceSlug: string;
  issueId: string;
}

/**
 * Creates a comment and invalidates the issue's thread so the new entry lands
 * in cache immediately. Invalidation (rather than patching) keeps the client
 * consistent when the backend normalizes a reply's parent.
 */
export function useCreateComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workspaceSlug,
      issueId,
      body,
      parentCommentId,
    }: CreateCommentVariables) =>
      createIssueComment(workspaceSlug, issueId, { body, parentCommentId }),
    onSuccess: (_comment, { workspaceSlug, issueId }) => {
      queryClient.invalidateQueries({
        queryKey: commentQueryKeys.list(workspaceSlug, issueId),
      });
    },
  });
}