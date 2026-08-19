import { useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Spinner } from "@/components/ui/spinner";
import {
  Edit3Icon,
  MessageSquarePlusIcon,
  MoreHorizontalIcon,
  Trash2Icon,
} from "lucide-react";
import { ApiError } from "../../lib/api";
import { formatRelativeTime } from "../../lib/format";
import type { IssueComment } from "../../features/comments/api/comments-api";
import { useDeleteComment } from "../../features/comments/queries/use-delete-comment";
import { useUpdateComment } from "../../features/comments/queries/use-update-comment";
import { useCreateComment } from "../../features/comments/queries/use-create-comment";
import { Markdown } from "../markdown/markdown";
import { CommentComposer } from "./comment-composer";

interface CommentItemProps {
  workspaceSlug: string;
  issueId: string;
  comment: IssueComment;
  currentUserId: string;
  /** Whether the current user may delete anyone's comment (admin/owner). */
  canDeleteOthers: boolean;
  /** Renders with reduced emphasis and extra indent (nested replies). */
  isReply?: boolean;
}

const INITIALS = (() => {
  function getInitials(name: string): string {
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }
  return getInitials;
})();

/**
 * A single comment in the thread. Shows the author avatar/name, relative
 * timestamp, and the body. The author can edit or delete; admins/owners can
 * delete anyone's comment. Replies collapse onto their root (backend-enforced).
 */
export function CommentItem({
  workspaceSlug,
  issueId,
  comment,
  currentUserId,
  canDeleteOthers,
  isReply = false,
}: CommentItemProps) {
  const updateMutation = useUpdateComment();
  const deleteMutation = useDeleteComment();
  const createMutation = useCreateComment();
  const [editing, setEditing] = useState(false);
  const [replying, setReplying] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const isOwn = comment.authorId === currentUserId;
  const canDelete = isOwn || canDeleteOthers;

  const deleting =
    deleteMutation.isPending && deleteMutation.variables?.commentId === comment.id;

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync({
        workspaceSlug,
        issueId,
        commentId: comment.id,
      });
      toast.success("Comment deleted.");
    } catch (error) {
      toast.error(commentActionError(error));
    }
  }

  async function handleUpdate(body: string) {
    if (body === comment.body) {
      setEditing(false);
      return;
    }
    try {
      await updateMutation.mutateAsync({
        workspaceSlug,
        issueId,
        commentId: comment.id,
        body,
      });
      toast.success("Comment updated.");
      setEditing(false);
    } catch (error) {
      toast.error(commentActionError(error));
    }
  }

  async function handleReply(body: string) {
    try {
      await createMutation.mutateAsync({
        workspaceSlug,
        issueId,
        body,
        parentCommentId: comment.id,
      });
      toast.success("Reply added.");
      setReplying(false);
    } catch (error) {
      toast.error(commentActionError(error));
    }
  }

  return (
    <li
      className={
        isReply ? "flex gap-3 rounded-lg bg-canvas-soft/50 p-3" : "flex gap-3"
      }
    >
      <Avatar size="sm" className="mt-0.5">
        {comment.author.avatarUrl && (
          <AvatarImage src={comment.author.avatarUrl} alt={comment.author.name} />
        )}
        <AvatarFallback>{INITIALS(comment.author.name)}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{comment.author.name}</span>
          <span className="text-xs text-muted-foreground">
            {formatRelativeTime(comment.createdAt)}
          </span>
        </div>

        {editing ? (
          <CommentComposer
            initialValue={comment.body}
            submitLabel="Save"
            onSubmit={handleUpdate}
            isSubmitting={updateMutation.isPending}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <Markdown compact>{comment.body}</Markdown>
        )}

        {!isReply && !editing && (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="px-2 text-xs text-muted-foreground"
              onClick={() => setReplying((value) => !value)}
            >
              <MessageSquarePlusIcon className="size-3.5" aria-hidden="true" />
              Reply
            </Button>

            {canDelete && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground [&_svg]:size-3.5"
                    aria-label={`More options for ${comment.author.name}'s comment`}
                  >
                    <MoreHorizontalIcon aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" sideOffset={4}>
                  {isOwn && (
                    <DropdownMenuItem onSelect={() => setEditing(true)} disabled={updateMutation.isPending || deleteMutation.isPending}>
                      <Edit3Icon className="size-4" aria-hidden="true" />
                      Edit
                    </DropdownMenuItem>
                  )}
                  {canDelete && (
                    <>
                      {isOwn && <DropdownMenuSeparator />}
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => setConfirmDeleteOpen(true)}
                        disabled={updateMutation.isPending || deleteMutation.isPending}
                      >
                        <Trash2Icon className="size-4" aria-hidden="true" />
                        Delete
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        )}

        {replying && !editing && (
          <div className="mt-2 rounded-lg border border-hairline bg-card p-3">
            <CommentComposer
              placeholder="Reply to this comment…"
              submitLabel="Reply"
              onSubmit={handleReply}
              onCancel={() => setReplying(false)}
            />
          </div>
        )}

        <AlertDialog
          open={confirmDeleteOpen}
          onOpenChange={setConfirmDeleteOpen}
        >
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this comment?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes the comment and its replies permanently.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={deleting}
                onClick={() => void handleDelete()}
              >
                {deleting && <Spinner className="size-4" />}
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
}

export function commentActionError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 400) return "Invalid comment.";
    if (error.status === 403) return "You don't have permission to do that.";
    if (error.status === 404) return "This comment no longer exists.";
    if (error.status === 429) {
      return "Too many requests. Please try again in a minute.";
    }
  }
  return "Something went wrong. Please try again.";
}