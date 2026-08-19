import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  type IssuePriority,
  type IssueStatus,
  type IssueType,
} from "@nimbus/types/constants.js";
import {
  createIssueSchema,
  updateIssueSchema,
} from "@nimbus/types/schemas/issue.js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { MarkdownToolbar } from "../../components/markdown/markdown-toolbar";
import { DatePicker } from "../../components/date/date-picker";
import { Trash2Icon } from "lucide-react";
import { ApiError } from "../../lib/api";
import { formatIssueKey } from "../../lib/format";
import type { IssueDetail } from "../../features/issues/api/issues-api";
import type { IssueTemplate } from "../../features/templates/api/templates-api";
import { useCreateIssue } from "../../features/issues/queries/use-create-issue";
import { useDeleteIssue } from "../../features/issues/queries/use-delete-issue";
import { useUpdateIssue } from "../../features/issues/queries/use-update-issue";
import { useSprints } from "../../features/sprints/queries/use-sprints";
import { useAddIssuesToSprint } from "../../features/sprints/queries/use-sprints";
import { useRemoveIssuesFromSprint } from "../../features/sprints/queries/use-sprints";
import type { WorkspaceLabel } from "../../features/labels/api/labels-api";
import type { WorkspaceMember } from "../../features/workspaces/api/members-api";

interface IssueDialogProps {
  workspaceSlug: string;
  /** The issue being edited, or `null`/`undefined` to create a new one. */
  issue?: IssueDetail | null;
  /** Status preselected when creating from a board column; ignored while editing. */
  initialStatus?: IssueStatus;
  /** Sprint preselected when creating from a scoped board; ignored while editing. */
  initialSprintId?: string;
  /** Whether to offer the delete action; only true for creators/admins (backend-enforced). */
  canDelete?: boolean;
  members: WorkspaceMember[] | undefined;
  labels: WorkspaceLabel[] | undefined;
  /** Workspace templates offered as a prefill when creating; ignored while editing. */
  templates?: IssueTemplate[] | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Shared create/edit dialog for issues. On edit, `labelIds` is always sent as
 * the *full desired set* (replace semantics) — the form seeds from the issue's
 * current labels so a stale partial list is never submitted.
 */
export function IssueDialog({
  workspaceSlug,
  issue,
  initialStatus = "todo",
  initialSprintId,
  canDelete = false,
  members,
  labels,
  templates,
  open,
  onOpenChange,
}: IssueDialogProps) {
  const isEditing = Boolean(issue);
  const createMutation = useCreateIssue();
  const updateMutation = useUpdateIssue();
  const deleteMutation = useDeleteIssue();
  const addToSprintMutation = useAddIssuesToSprint();
  const removeFromSprintMutation = useRemoveIssuesFromSprint();
  const { data: sprints } = useSprints(workspaceSlug);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<IssueStatus>("todo");
  const [priority, setPriority] = useState<IssuePriority>("none");
  const [type, setType] = useState<IssueType>("task");
  /** Estimate as a free-text string; `""` = unestimated / clear. */
  const [estimate, setEstimate] = useState("");
  const [assigneeId, setAssigneeId] = useState<string>("unassigned");
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);
  /** Template preselected as a prefill while creating; `""` = none. */
  const [templateId, setTemplateId] = useState("");
  const [startDate, setStartDate] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState<string | null>(null);
  /** Selected sprint, or the `"backlog"` sentinel for none. */
  const [sprintId, setSprintId] = useState<string>("backlog");
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const isSubmitting =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending ||
    addToSprintMutation.isPending ||
    removeFromSprintMutation.isPending;

  useEffect(() => {
    if (open) {
      setTitle(issue?.title ?? "");
      setDescription(issue?.description ?? "");
      setStatus(issue?.status ?? initialStatus);
      setPriority(issue?.priority ?? "none");
      setType(issue?.type ?? "task");
      setEstimate(issue?.estimate === null ? "" : String(issue?.estimate ?? ""));
      setAssigneeId(issue?.assigneeId ?? "unassigned");
      setSelectedLabelIds(issue?.labels.map((label) => label.id) ?? []);
      setStartDate(issue?.startDate ?? null);
      setDueDate(issue?.dueDate ?? null);
      setSprintId(issue?.sprintId ?? initialSprintId ?? "backlog");
      setTemplateId("");
      setFormError(null);
      setConfirmDeleteOpen(false);
    }
  }, [open, issue, initialStatus, initialSprintId]);

  function toggleLabel(labelId: string) {
    setSelectedLabelIds((current) =>
      current.includes(labelId)
        ? current.filter((id) => id !== labelId)
        : [...current, labelId],
    );
  }

  function applyTemplate(template: IssueTemplate) {
    setTitle(template.title);
    setDescription(template.description ?? "");
    setPriority(template.priority);
    setType(template.type);
    setEstimate(template.estimate === null ? "" : String(template.estimate));
    setAssigneeId(template.assigneeId ?? "unassigned");
    setSelectedLabelIds(template.labelIds);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (isEditing && issue) {
      const currentLabelIds = issue.labels.map((label) => label.id);
      const labelIdsChanged =
        selectedLabelIds.length !== currentLabelIds.length ||
        selectedLabelIds.some((id) => !currentLabelIds.includes(id));

      const parsed = updateIssueSchema.safeParse({
        title: title !== issue.title ? title : undefined,
        description:
          description !== (issue.description ?? "") ? description : undefined,
        status: status !== issue.status ? status : undefined,
        priority: priority !== issue.priority ? priority : undefined,
        type: type !== issue.type ? type : undefined,
        estimate:
          estimate !== (issue.estimate === null ? "" : String(issue.estimate))
            ? estimate === ""
              ? null
              : Number(estimate)
            : undefined,
        assigneeId:
          assigneeId === "unassigned"
            ? issue.assigneeId === null
              ? undefined
              : null
            : assigneeId !== issue.assigneeId
              ? assigneeId
              : undefined,
        startDate:
          startDate !== (issue.startDate ?? null) ? startDate : undefined,
        dueDate: dueDate !== (issue.dueDate ?? null) ? dueDate : undefined,
        labelIds: labelIdsChanged ? selectedLabelIds : undefined,
      });
      if (!parsed.success) {
        setFormError(
          parsed.error.issues[0]?.message ?? "Invalid issue details.",
        );
        return;
      }
      // Sprint membership lives on `sprint_issues`, not the issue row, so a
      // change is a separate call (add-to-sprint vs. back-to-backlog).
      const oldSprintId = issue.sprintId ?? null;
      const nextSprintId = sprintId === "backlog" ? null : sprintId;
      const sprintChanged = nextSprintId !== oldSprintId;
      const issueFieldsChanged = Object.keys(parsed.data).length > 0;

      if (!issueFieldsChanged && !sprintChanged) {
        onOpenChange(false);
        return;
      }

      try {
        const tasks: Promise<unknown>[] = [];
        if (issueFieldsChanged) {
          tasks.push(
            updateMutation.mutateAsync({
              workspaceSlug,
              issueId: issue.id,
              ...parsed.data,
            }),
          );
        }
        if (sprintChanged) {
          if (nextSprintId) {
            tasks.push(
              addToSprintMutation.mutateAsync({
                workspaceSlug,
                sprintId: nextSprintId,
                issueIds: [issue.id],
              }),
            );
          } else if (oldSprintId) {
            tasks.push(
              removeFromSprintMutation.mutateAsync({
                workspaceSlug,
                sprintId: oldSprintId,
                issueIds: [issue.id],
              }),
            );
          }
        }
        await Promise.all(tasks);
        toast.success("Issue updated.");
        onOpenChange(false);
      } catch (error) {
        setFormError(issueActionError(error));
      }
      return;
    }

    const parsed = createIssueSchema.safeParse({
      title,
      description: description.trim() ? description : null,
      status,
      priority,
      type,
      estimate: estimate.trim() === "" ? null : Number(estimate),
      assigneeId: assigneeId === "unassigned" ? null : assigneeId,
      startDate,
      dueDate,
      sprintId: sprintId === "backlog" ? undefined : sprintId,
      labelIds: selectedLabelIds.length > 0 ? selectedLabelIds : undefined,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid issue details.");
      return;
    }
    try {
      await createMutation.mutateAsync({ workspaceSlug, ...parsed.data });
      toast.success("Issue created.");
      onOpenChange(false);
    } catch (error) {
      setFormError(issueActionError(error));
    }
  }

  async function handleDelete() {
    if (!issue) return;
    try {
      await deleteMutation.mutateAsync({ workspaceSlug, issueId: issue.id });
      toast.success("Issue deleted.");
      onOpenChange(false);
    } catch (error) {
      setFormError(issueActionError(error));
      setConfirmDeleteOpen(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit issue" : "New issue"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? `Update the details, status, assignee, or labels of ${formatIssueKey(issue?.number ?? 0)}.`
              : "Add a task to the board."}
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

          {!isEditing && templates && templates.length > 0 && (
            <div className="flex flex-col gap-2">
              <Label>Template</Label>
              <Select
                value={templateId}
                onValueChange={(value) => {
                  setTemplateId(value);
                  const template = templates.find((item) => item.id === value);
                  if (template) applyTemplate(template);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">
                    None — start from scratch
                  </SelectItem>
                  {templates.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="issue-title">Title</Label>
            <Input
              id="issue-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Fix login race condition"
              maxLength={200}
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="issue-description">Description</Label>
            <MarkdownToolbar
              value={description}
              onChange={setDescription}
              textareaRef={descriptionRef}
            />
            <Textarea
              id="issue-description"
              ref={descriptionRef}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Optional details…"
              rows={3}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as IssueStatus)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ISSUE_STATUSES.map((item) => (
                    <SelectItem key={item} value={item} className="capitalize">
                      {statusOptionLabel(item)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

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
                      {priorityOptionLabel(item)}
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
          </div>

          <div className="flex flex-col gap-2">
            <Label>Assignee</Label>
            <Select
              value={assigneeId}
              onValueChange={(value) => setAssigneeId(value)}
            >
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

          <div className="flex flex-col gap-2">
            <Label>Sprint</Label>
            <Select value={sprintId} onValueChange={(value) => setSprintId(value)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="backlog">Backlog</SelectItem>
                {sprints?.map((sprint) => (
                  <SelectItem key={sprint.id} value={sprint.id}>
                    {sprint.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label>Start date</Label>
              <DatePicker
                value={startDate}
                onChange={setStartDate}
                placeholder="No start date"
                aria-label="Start date"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Due date</Label>
              <DatePicker
                value={dueDate}
                onChange={setDueDate}
                placeholder="No due date"
                aria-label="Due date"
              />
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

          <DialogFooter className="gap-2 sm:justify-between">
            {isEditing && canDelete ? (
              <AlertDialog
                open={confirmDeleteOpen}
                onOpenChange={setConfirmDeleteOpen}
              >
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-muted-foreground hover:text-destructive"
                    disabled={isSubmitting}
                  >
                    <Trash2Icon className="size-4" aria-hidden="true" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent size="sm">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this issue?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This removes the issue and its activity permanently.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      disabled={deleteMutation.isPending}
                      onClick={() => void handleDelete()}
                    >
                      {deleteMutation.isPending && (
                        <Spinner className="size-4" />
                      )}
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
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
                {isEditing ? "Save changes" : "Create issue"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function statusOptionLabel(status: IssueStatus): string {
  return status.replace(/_/g, " ");
}

function priorityOptionLabel(priority: IssuePriority): string {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

function issueActionError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 400) {
      return "Please fix the highlighted fields and try again.";
    }
    if (error.status === 403) {
      return "You don't have permission to do that.";
    }
    if (error.status === 404) {
      return "This issue no longer exists.";
    }
    if (error.status === 429) {
      return "Too many requests. Please try again in a minute.";
    }
  }
  return "Something went wrong. Please try again.";
}
