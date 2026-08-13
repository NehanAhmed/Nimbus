import { useMemo } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { AlertCircleIcon, MessageSquareIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import type { IssueComment } from "../../features/comments/api/comments-api";
import { useComments } from "../../features/comments/queries/use-comments";
import { useCreateComment } from "../../features/comments/queries/use-create-comment";
import { CommentComposer } from "./comment-composer";
import { CommentItem, commentActionError } from "./comment-item";

interface CommentThreadProps {
  workspaceSlug: string;
  issueId: string;
  currentUserId: string;
  /** Whether the current user may delete anyone's comment (admin/owner). */
  canDeleteOthers: boolean;
}

/**
 * The issue's comment thread. Rendered between the description and the
 * activity feed: a root composer on top, then root comments with their
 * (single-level, backend-collapsed) replies nested beneath each one.
 */
export function CommentThread({
  workspaceSlug,
  issueId,
  currentUserId,
  canDeleteOthers,
}: CommentThreadProps) {
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useComments(workspaceSlug, issueId);
  const createMutation = useCreateComment();

  const { roots, repliesByParent } = useMemo(() => {
    const all = data?.pages.flatMap((page) => page.items) ?? [];
    const roots: IssueComment[] = [];
    const repliesByParent = new Map<string, IssueComment[]>();
    for (const comment of all) {
      if (comment.parentCommentId) {
        const list = repliesByParent.get(comment.parentCommentId) ?? [];
        list.push(comment);
        repliesByParent.set(comment.parentCommentId, list);
      } else {
        roots.push(comment);
      }
    }
    return { roots, repliesByParent };
  }, [data]);

  async function handleCreate(body: string) {
    try {
      await createMutation.mutateAsync({ workspaceSlug, issueId, body });
      toast.success("Comment added.");
    } catch (err) {
      toast.error(commentActionError(err));
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <MessageSquareIcon className="size-4 text-muted-foreground" aria-hidden="true" />
          Comments
        </h2>

        <CommentComposer
          placeholder="Add a comment…"
          submitLabel="Comment"
          onSubmit={handleCreate}
          isSubmitting={createMutation.isPending}
        />

        {isError && (
          <Alert variant="destructive">
            <AlertCircleIcon aria-hidden="true" />
            <AlertDescription className="flex items-center justify-between gap-3">
              <span>
                {error instanceof Error
                  ? error.message
                  : "Failed to load comments."}
              </span>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {!isError && isPending && (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        )}

        {!isError && !isPending && roots.length === 0 && (
          <Empty>
            <EmptyMedia variant="icon">
              <MessageSquareIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyContent>
              <EmptyHeader>
                <EmptyTitle>No comments yet</EmptyTitle>
                <EmptyDescription>
                  Start the conversation about this issue.
                </EmptyDescription>
              </EmptyHeader>
            </EmptyContent>
          </Empty>
        )}

        {!isError && !isPending && roots.length > 0 && (
          <ol className="flex flex-col gap-4">
            {roots.map((comment) => (
              <li key={comment.id}>
                <ol className="flex flex-col gap-3">
                  <CommentItem
                    workspaceSlug={workspaceSlug}
                    issueId={issueId}
                    comment={comment}
                    currentUserId={currentUserId}
                    canDeleteOthers={canDeleteOthers}
                  />
                  {repliesByParent.get(comment.id)?.map((reply) => (
                    <CommentItem
                      key={reply.id}
                      workspaceSlug={workspaceSlug}
                      issueId={issueId}
                      comment={reply}
                      currentUserId={currentUserId}
                      canDeleteOthers={canDeleteOthers}
                      isReply
                    />
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        )}

        {!isError && !isPending && hasNextPage && (
          <div className="flex justify-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void fetchNextPage()}
              disabled={isFetchingNextPage}
            >
              {isFetchingNextPage ? (
                <Spinner className="size-4" />
              ) : (
                <PlusIcon className="size-4" aria-hidden="true" />
              )}
              Load more
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}