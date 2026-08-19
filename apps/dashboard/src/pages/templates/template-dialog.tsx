import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  ISSUE_PRIORITIES,
  ISSUE_TYPES,
  RECURRENCE_FREQUENCIES,
  type IssuePriority,
  type IssueType,
  type RecurrenceFrequency,
} from "@nimbus/types/constants.js";
import {
  createIssueTemplateSchema,
  updateIssueTemplateSchema,
} from "@nimbus/types/schemas/template.js";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "../../lib/api";
import type { IssueTemplate } from "../../features/templates/api/templates-api";
import { useCreateTemplate } from "../../features/templates/queries/use-create-template";
import { useUpdateTemplate } from "../../features/templates/queries/use-update-template";
import type { WorkspaceLabel } from "../../features/labels/api/labels-api";
import type { WorkspaceMember } from "../../features/workspaces/api/members-api";

interface TemplateDialogProps {
  workspaceSlug: string;
  /** The template being edited, or `null`/`undefined` to create a new one. */
  template?: IssueTemplate | null;
  members: WorkspaceMember[] | undefined;
  labels: WorkspaceLabel[] | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Shared create/edit dialog for issue templates. Requires the admin role in
 * the workspace (enforced by the backend); the parent decides whether to offer
 * it. Validation mirrors the shared `createIssueTemplateSchema` /
 * `updateIssueTemplateSchema`.
 */
export function TemplateDialog({
  workspaceSlug,
  template,
  members,
  labels,
  open,
  onOpenChange,
}: TemplateDialogProps) {
  const isEditing = Boolean(template);
  const createMutation = useCreateTemplate(workspaceSlug);
  const updateMutation = useUpdateTemplate(workspaceSlug);

  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<IssuePriority>("none");
  const [type, setType] = useState<IssueType>("task");
  /** Estimate as a free-text string; `""` = unestimated / clear. */
  const [estimate, setEstimate] = useState("");
  const [assigneeId, setAssigneeId] = useState<string>("unassigned");
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);
  const [recurrence, setRecurrence] =
    useState<RecurrenceFrequency>("none");
  const [formError, setFormError] = useState<string | null>(null);

  const isSubmitting =
    createMutation.isPending || updateMutation.isPending;

  // Seed the form from the template being edited each time the dialog opens.
  useEffect(() => {
    if (open) {
      setName(template?.name ?? "");
      setTitle(template?.title ?? "");
      setDescription(template?.description ?? "");
      setPriority(template?.priority ?? "none");
      setType(template?.type ?? "task");
      setEstimate(
        template?.estimate === null || template?.estimate === undefined
          ? ""
          : String(template.estimate),
      );
      setAssigneeId(template?.assigneeId ?? "unassigned");
      setSelectedLabelIds(template?.labelIds ?? []);
      setRecurrence(template?.recurrence ?? "none");
      setFormError(null);
    }
  }, [open, template]);

  function toggleLabel(labelId: string) {
    setSelectedLabelIds((current) =>
      current.includes(labelId)
        ? current.filter((id) => id !== labelId)
        : [...current, labelId],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (isEditing && template) {
      const parsed = updateIssueTemplateSchema.safeParse({
        name: name.trim() === template.name ? undefined : name,
        title: title !== template.title ? title : undefined,
        description:
          description !== (template.description ?? "")
            ? description.trim()
              ? description
              : null
            : undefined,
        priority: priority !== template.priority ? priority : undefined,
        type: type !== template.type ? type : undefined,
        estimate:
          estimate !==
          (template.estimate === null || template.estimate === undefined
            ? ""
            : String(template.estimate))
            ? estimate === ""
              ? null
              : Number(estimate)
            : undefined,
        assigneeId:
          assigneeId === "unassigned"
            ? template.assigneeId === null
              ? undefined
              : null
            : assigneeId !== template.assigneeId
              ? assigneeId
              : undefined,
        labelIds:
          selectedLabelIds.length !== template.labelIds.length ||
          selectedLabelIds.some((id) => !template.labelIds.includes(id))
            ? selectedLabelIds
            : undefined,
        recurrence:
          recurrence !== template.recurrence ? recurrence : undefined,
      });
      if (!parsed.success) {
        setFormError(
          parsed.error.issues[0]?.message ?? "Invalid template details.",
        );
        return;
      }
      try {
        await updateMutation.mutateAsync({
          templateId: template.id,
          input: parsed.data,
        });
        toast.success("Template updated.");
        onOpenChange(false);
      } catch (error) {
        setFormError(templateActionError(error));
      }
      return;
    }

    const parsed = createIssueTemplateSchema.safeParse({
      name,
      title,
      description: description.trim() ? description : null,
      priority,
      type,
      estimate: estimate.trim() === "" ? null : Number(estimate),
      assigneeId: assigneeId === "unassigned" ? null : assigneeId,
      labelIds: selectedLabelIds.length > 0 ? selectedLabelIds : undefined,
      recurrence,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid template.");
      return;
    }
    try {
      await createMutation.mutateAsync(parsed.data);
      toast.success("Template created.");
      onOpenChange(false);
    } catch (error) {
      setFormError(templateActionError(error));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit template" : "New template"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the details of this template."
              : "Define an issue that can be applied any time — or on a schedule."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          {formError && (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="template-name">Name</Label>
              <Input
                id="template-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Weekly standup notes"
                maxLength={80}
                autoFocus
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="template-recurrence">Schedule</Label>
              <Select
                value={recurrence}
                onValueChange={(value) =>
                  setRecurrence(value as RecurrenceFrequency)
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RECURRENCE_FREQUENCIES.map((item) => (
                    <SelectItem key={item} value={item} className="capitalize">
                      {recurrenceOptionLabel(item)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="template-title">Issue title</Label>
            <Input
              id="template-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Write weekly product update"
              maxLength={200}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="template-description">Issue description</Label>
            <Textarea
              id="template-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Optional details…"
              rows={3}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label>Priority</Label>
              <Select
                value={priority}
                onValueChange={(value) => setPriority(value as IssuePriority)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ISSUE_PRIORITIES.map((item) => (
                    <SelectItem key={item} value={item} className="capitalize">
                      {item.charAt(0).toUpperCase() + item.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Type</Label>
              <Select
                value={type}
                onValueChange={(value) => setType(value as IssueType)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ISSUE_TYPES.map((item) => (
                    <SelectItem key={item} value={item} className="capitalize">
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Estimate (points)</Label>
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={estimate}
                onChange={(event) => setEstimate(event.target.value)}
                placeholder="Unestimated"
                aria-label="Estimate in story points"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Assignee</Label>
              <Select value={assigneeId} onValueChange={(value) => setAssigneeId(value)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {members?.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Labels</Label>
            {!labels || labels.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No labels yet. Add some on the Labels page.
              </p>
            ) : (
              <ul className="flex flex-col gap-1 rounded-md border border-hairline p-2">
                {labels.map((label) => (
                  <li key={label.id}>
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 text-sm hover:bg-canvas-soft">
                      <Checkbox
                        checked={selectedLabelIds.includes(label.id)}
                        onCheckedChange={() => toggleLabel(label.id)}
                        aria-label={`Toggle label ${label.name}`}
                      />
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: label.color }}
                        aria-hidden="true"
                      />
                      {label.name}
                    </label>
                  </li>
                ))}
              </ul>
            )}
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
              {isEditing ? "Save changes" : "Create template"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function recurrenceOptionLabel(recurrence: RecurrenceFrequency): string {
  switch (recurrence) {
    case "daily":
      return "Every day";
    case "weekly":
      return "Every week";
    case "monthly":
      return "Every month";
    default:
      return "None (apply manually)";
  }
}

function templateActionError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "Only admins can manage templates.";
    }
    if (error.status === 409) {
      return "A template with this name already exists.";
    }
    if (error.status === 429) {
      return "Too many requests. Please try again in a minute.";
    }
  }
  return "Something went wrong. Please try again.";
}
