import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@nimbus/ui/lib/utils";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import {
  CalendarRangeIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { ApiError } from "../../../lib/api";
import { formatDay } from "../../../lib/dates";
import { useDeleteSprint, useSprints, useUpdateSprint } from "../queries/use-sprints";
import type { Sprint } from "../api/sprints-api";
import { SprintDialog } from "./sprint-dialog";

interface SprintsManagerProps {
  workspaceSlug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * The sprints management surface: lists every sprint with its scope, dates,
 * issue count and active state, and offers create/edit/delete plus "make this
 * the active sprint".
 */
export function SprintsManager({
  workspaceSlug,
  open,
  onOpenChange,
}: SprintsManagerProps) {
  const { data: sprints, isPending, refetch } = useSprints(workspaceSlug);
  const updateSprint = useUpdateSprint();
  const deleteSprint = useDeleteSprint();

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Sprint | null>(null);
  const [deleting, setDeleting] = useState<Sprint | null>(null);

  const activeSprint = sprints?.find((sprint) => sprint.isActive) ?? null;

  async function handleMakeActive(sprint: Sprint) {
    try {
      await updateSprint.mutateAsync({
        workspaceSlug,
        sprintId: sprint.id,
        input: { isActive: true },
      });
      toast.success(`${sprint.name} is now the active sprint.`);
    } catch {
      toast.error("Couldn't change the active sprint.");
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await deleteSprint.mutateAsync({ workspaceSlug, sprintId: deleting.id });
      toast.success("Sprint deleted. Its issues moved to backlog.");
      setDeleting(null);
      void refetch();
    } catch (error) {
      toast.error(
        error instanceof ApiError && error.status === 404
          ? "This sprint no longer exists."
          : "Couldn't delete the sprint.",
      );
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Sprints</DialogTitle>
            <DialogDescription>
              Plan issues into time-boxed sprints. The board can be scoped to
              any sprint or to the backlog.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            {isPending && (
              <div className="flex items-center justify-center py-8">
                <Spinner className="size-5" />
              </div>
            )}

            {!isPending && (sprints?.length ?? 0) === 0 && (
              <p className="rounded-md border border-hairline bg-canvas-soft px-3 py-6 text-center text-sm text-muted-foreground">
                No sprints yet. Create one to start planning.
              </p>
            )}

            {sprints?.map((sprint) => (
              <div
                key={sprint.id}
                className={cn(
                  "flex flex-col gap-2 rounded-md border border-hairline bg-card p-3",
                  sprint.isActive && "border-primary/40",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="truncate text-sm font-medium">{sprint.name}</p>
                    {sprint.isActive ? (
                      <Badge className="shrink-0">Active</Badge>
                    ) : (
                      activeSprint && (
                        <button
                          type="button"
                          onClick={() => void handleMakeActive(sprint)}
                          className="shrink-0 text-xs font-medium text-primary hover:underline"
                        >
                          Make active
                        </button>
                      )
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      onClick={() => setEditing(sprint)}
                      aria-label={`Edit ${sprint.name}`}
                    >
                      <PencilIcon className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleting(sprint)}
                      aria-label={`Delete ${sprint.name}`}
                    >
                      <Trash2Icon className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {sprint.goal && (
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {sprint.goal}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <CalendarRangeIcon className="size-3.5" aria-hidden="true" />
                    {sprint.startDate && sprint.endDate ? (
                      `${formatDay(sprint.startDate)} – ${formatDay(sprint.endDate)}`
                    ) : sprint.startDate ? (
                      `Starts ${formatDay(sprint.startDate)}`
                    ) : sprint.endDate ? (
                      `Ends ${formatDay(sprint.endDate)}`
                    ) : (
                      "No dates set"
                    )}
                  </span>
                  <span>
                    {sprint.issueCount}{" "}
                    {sprint.issueCount === 1 ? "issue" : "issues"}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(true)}
              disabled={isPending}
            >
              <PlusIcon className="size-4" aria-hidden="true" />
              New sprint
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {createOpen && (
        <SprintDialog
          workspaceSlug={workspaceSlug}
          sprint={null}
          open={createOpen}
          onOpenChange={setCreateOpen}
        />
      )}

      {editing && (
        <SprintDialog
          workspaceSlug={workspaceSlug}
          sprint={editing}
          open={Boolean(editing)}
          onOpenChange={(next) => {
            if (!next) setEditing(null);
          }}
        />
      )}

      <AlertDialog open={Boolean(deleting)} onOpenChange={(next) => {
        if (!next) setDeleting(null);
      }}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this sprint?</AlertDialogTitle>
            <AlertDialogDescription>
              The issues in this sprint move back to the backlog. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteSprint.isPending}
              onClick={() => void handleDelete()}
            >
              {deleteSprint.isPending && <Spinner className="size-4" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
