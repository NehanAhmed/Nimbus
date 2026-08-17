import { useRef, useState, type FormEvent } from "react";
import { createCommentSchema } from "@nimbus/types/schemas/comment.js";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownToolbar } from "../markdown/markdown-toolbar";

interface CommentComposerProps {
  /** Placeholder text for the textarea. */
  placeholder?: string;
  /** Primary action label. */
  submitLabel?: string;
  /** Seed value (edit mode). */
  initialValue?: string;
  /** Called with a non-empty trimmed body; `isSubmitting` is driven by the caller. */
  onSubmit: (body: string) => Promise<void> | void;
  isSubmitting?: boolean;
  /** Renders a "Cancel" button that resets the composer (edit/reply mode). */
  onCancel?: () => void;
}

/**
 * Shared composer for new comments, replies, and edits. Validation mirrors the
 * shared `createCommentSchema`; submit passes a trimmed, non-empty body up to
 * the caller's mutation, which owns `isSubmitting`.
 */
export function CommentComposer({
  placeholder = "Write a comment…",
  submitLabel = "Comment",
  initialValue = "",
  onSubmit,
  isSubmitting = false,
  onCancel,
}: CommentComposerProps) {
  const [body, setBody] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = createCommentSchema.safeParse({ body });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid comment.");
      return;
    }

    await onSubmit(parsed.data.body);
    setBody("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <MarkdownToolbar value={body} onChange={setBody} textareaRef={textareaRef} />
      <Textarea
        ref={textareaRef}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder={placeholder}
        rows={3}
        aria-label={placeholder}
        aria-invalid={Boolean(error)}
      />
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting && <Spinner className="size-4" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}