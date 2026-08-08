import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  createLabelSchema,
  updateLabelSchema,
} from "@nimbus/types/schemas/label.js";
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
import { cn } from "@/lib/utils";
import { ApiError } from "../../lib/api";
import type { WorkspaceLabel } from "../../features/labels/api/labels-api";
import { useCreateLabel } from "../../features/labels/queries/use-create-label";
import { useUpdateLabel } from "../../features/labels/queries/use-update-label";

const LABEL_COLOR_PRESETS = [
  "#d73a4a",
  "#0e8a16",
  "#0075de",
  "#8250df",
  "#bf3989",
  "#e36209",
  "#1f6feb",
  "#2a9d99",
  "#953800",
  "#6f42c1",
] as const;

interface LabelDialogProps {
  workspaceSlug: string;
  /** The label being edited, or `null`/`undefined` to create a new one. */
  label?: WorkspaceLabel | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Shared create/edit dialog for workspace labels. Requires the admin role in
 * the workspace (enforced by the backend); the parent decides whether to offer
 * it. Validation mirrors the shared `createLabelSchema` / `updateLabelSchema`.
 */
export function LabelDialog({
  workspaceSlug,
  label,
  open,
  onOpenChange,
}: LabelDialogProps) {
  const isEditing = Boolean(label);
  const createMutation = useCreateLabel();
  const updateMutation = useUpdateLabel();

  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLOR_PRESETS[0]);
  const [formError, setFormError] = useState<string | null>(null);

  const isSubmitting =
    createMutation.isPending || updateMutation.isPending;

  // Seed the form from the label being edited each time the dialog opens.
  useEffect(() => {
    if (open) {
      setName(label?.name ?? "");
      setColor(label?.color ?? LABEL_COLOR_PRESETS[0]);
      setFormError(null);
    }
  }, [open, label]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (isEditing && label) {
      const parsed = updateLabelSchema.safeParse({
        name: name.trim() === label.name ? undefined : name,
        color: color === label.color ? undefined : color,
      });
      if (!parsed.success) {
        setFormError(parsed.error.issues[0]?.message ?? "Invalid label.");
        return;
      }
      try {
        await updateMutation.mutateAsync({
          workspaceSlug,
          labelId: label.id,
          name: parsed.data.name,
          color: parsed.data.color,
        });
        toast.success("Label updated.");
        onOpenChange(false);
      } catch (error) {
        setFormError(labelActionError(error));
      }
      return;
    }

    const parsed = createLabelSchema.safeParse({ name, color });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid label.");
      return;
    }
    try {
      await createMutation.mutateAsync({
        workspaceSlug,
        name: parsed.data.name,
        color: parsed.data.color,
      });
      toast.success("Label created.");
      onOpenChange(false);
    } catch (error) {
      setFormError(labelActionError(error));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit label" : "New label"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Rename the label or pick a new color."
              : "Create a color-coded tag to group issues."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          {formError && (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="label-name">Name</Label>
            <Input
              id="label-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. bug, design, backend"
              maxLength={50}
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="label-color">Color</Label>
            <div className="flex items-center gap-2">
              <span
                className="size-6 shrink-0 rounded-md border border-hairline"
                style={{ backgroundColor: color }}
                aria-hidden="true"
              />
              <Input
                id="label-color"
                value={color}
                onChange={(event) => setColor(event.target.value)}
                placeholder="#ff0000"
                spellCheck={false}
                className="flex-1 font-mono"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {LABEL_COLOR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-label={`Use color ${preset}`}
                  className={cn(
                    "size-6 rounded-full border-2 border-transparent transition-[border-color,transform] hover:scale-110 focus-visible:border-ring focus-visible:outline-none",
                    color.toLowerCase() === preset && "border-foreground",
                  )}
                  style={{ backgroundColor: preset }}
                  onClick={() => setColor(preset)}
                />
              ))}
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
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
              {isEditing ? "Save changes" : "Create label"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function labelActionError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "Only admins can manage labels.";
    }
    if (error.status === 409) {
      return "A label with this name already exists.";
    }
    if (error.status === 429) {
      return "Too many requests. Please try again in a minute.";
    }
  }
  return "Something went wrong. Please try again.";
}
