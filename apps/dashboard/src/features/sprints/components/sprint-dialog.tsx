import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  createSprintSchema,
  updateSprintSchema,
} from "@nimbus/types/schemas/sprint.js";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "../../../components/date/date-picker";
import { ApiError } from "../../../lib/api";
import { useCreateSprint, useUpdateSprint } from "../queries/use-sprints";
import type { Sprint } from "../api/sprints-api";

interface SprintDialogProps {
  workspaceSlug: string;
  /** The sprint being edited, or `null`/`undefined` to create one. */
  sprint?: Sprint | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Create/edit dialog for a sprint. New sprints default to active (activating a
 * new sprint deactivates the previous one server-side); editing only sends the
 * fields that changed.
 */
export function SprintDialog({
  workspaceSlug,
  sprint,
  open,
  onOpenChange,
}: SprintDialogProps) {
  const isEditing = Boolean(sprint);
  const createMutation = useCreateSprint();
  const updateMutation = useUpdateSprint();

  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (open) {
      setName(sprint?.name ?? "");
      setGoal(sprint?.goal ?? "");
      setStartDate(sprint?.startDate ?? null);
      setEndDate(sprint?.endDate ?? null);
      setIsActive(sprint?.isActive ?? true);
      setFormError(null);
    }
  }, [open, sprint]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (isEditing && sprint) {
      const parsed = updateSprintSchema.safeParse({
        name: name !== sprint.name ? name : undefined,
        goal: goal !== (sprint.goal ?? "") ? (goal || null) : undefined,
        startDate:
          startDate !== (sprint.startDate ?? null) ? startDate : undefined,
        endDate: endDate !== (sprint.endDate ?? null) ? endDate : undefined,
        isActive: isActive !== sprint.isActive ? isActive : undefined,
      });
      if (!parsed.success) {
        setFormError(
          parsed.error.issues[0]?.message ?? "Invalid sprint details.",
        );
        return;
      }
      try {
        await updateMutation.mutateAsync({
          workspaceSlug,
          sprintId: sprint.id,
          input: parsed.data,
        });
        toast.success("Sprint updated.");
        onOpenChange(false);
      } catch (error) {
        setFormError(sprintActionError(error));
      }
      return;
    }

    const parsed = createSprintSchema.safeParse({
      name,
      goal: goal.trim() ? goal : null,
      startDate,
      endDate,
      isActive,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid sprint details.");
      return;
    }
    try {
      await createMutation.mutateAsync({ workspaceSlug, input: parsed.data });
      toast.success("Sprint created.");
      onOpenChange(false);
    } catch (error) {
      setFormError(sprintActionError(error));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit sprint" : "New sprint"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the sprint's scope, dates, or active state."
              : "Group a batch of issues toward a shared goal."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5"
          noValidate
        >
          {formError && (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="sprint-name">Name</Label>
            <Input
              id="sprint-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Sprint 1 — Landing page"
              maxLength={100}
              autoFocus
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="sprint-goal">Goal</Label>
            <Textarea
              id="sprint-goal"
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              placeholder="Optional — what does this sprint deliver?"
              rows={2}
              maxLength={1000}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label>Start date</Label>
              <DatePicker
                value={startDate}
                onChange={setStartDate}
                placeholder="No start date"
                aria-label="Sprint start date"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>End date</Label>
              <DatePicker
                value={endDate}
                onChange={setEndDate}
                placeholder="No end date"
                aria-label="Sprint end date"
              />
            </div>
          </div>

          <label className="flex items-center justify-between gap-3">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Active sprint</span>
              <span className="text-xs text-muted-foreground">
                The active-sprint view on the board shows the issues in this
                sprint.
              </span>
            </span>
            <Switch
              checked={isActive}
              onCheckedChange={setIsActive}
              aria-label="Active sprint"
            />
          </label>

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="pill" disabled={isSubmitting}>
              {isSubmitting && <Spinner className="size-4" />}
              {isEditing ? "Save changes" : "Create sprint"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function sprintActionError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "You don't have permission to do that.";
    }
    if (error.status === 404) {
      return "This sprint no longer exists.";
    }
    if (error.status === 429) {
      return "Too many requests. Please try again in a minute.";
    }
  }
  return "Something went wrong. Please try again.";
}
