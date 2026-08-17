import { EyeIcon, EyeOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useIssueWatchers,
  useToggleIssueWatch,
} from "../../features/watchers/queries/use-watchers";

/**
 * Watch/unwatch toggle for an issue. Watching opts the member into
 * `commented`/`status_changed` notifications; the button shows the watcher
 * count and flips optimistically.
 */
export function WatchButton({
  workspaceSlug,
  issueId,
}: {
  workspaceSlug: string;
  issueId: string;
}) {
  const { data } = useIssueWatchers(workspaceSlug, issueId);
  const toggleWatch = useToggleIssueWatch();

  const watching = data?.watching ?? false;
  const watcherCount = data?.items.length ?? 0;
  const isPending = toggleWatch.isPending;

  return (
    <Button
      variant="pill"
      size="lg"
      onClick={() =>
        toggleWatch.mutate({
          workspaceSlug,
          issueId,
          currentlyWatching: watching,
        })
      }
      disabled={isPending}
      className="gap-2"
    >
      {watching ? (
        <EyeOffIcon className="size-4" aria-hidden="true" />
      ) : (
        <EyeIcon className="size-4" aria-hidden="true" />
      )}
      {watching ? "Watching" : "Watch"}
      {watcherCount > 0 && (
        <span className="tabular-nums text-muted-foreground">
          {watcherCount}
        </span>
      )}
    </Button>
  );
}