import { useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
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
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  FileStackIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import type { RecurrenceFrequency } from "@nimbus/types/constants.js";
import { ApiError } from "../../lib/api";
import type { IssueTemplate } from "../../features/templates/api/templates-api";
import { useApplyTemplate } from "../../features/templates/queries/use-apply-template";
import { useDeleteTemplate } from "../../features/templates/queries/use-delete-template";
import { useTemplates } from "../../features/templates/queries/use-templates";
import { useWorkspace } from "../../features/workspaces/queries/use-workspace";
import { useWorkspaceMembers } from "../../features/workspaces/queries/use-workspace-members";
import { useLabels } from "../../features/labels/queries/use-labels";
import { TemplateDialog } from "./template-dialog";

/**
 * `GET /workspace/:ref/templates` management page. Readable and applicable by
 * every member; create/edit/delete actions are offered only to admins and
 * owners (the backend enforces the same guard on the write endpoints).
 */
export function TemplatesPage() {
  const { workspaceSlug } = useParams();
  const {
    data: workspace,
    isPending: isWorkspacePending,
    isError: isWorkspaceError,
    error: workspaceError,
    refetch: refetchWorkspace,
  } = useWorkspace(workspaceSlug);
  const {
    data: templates,
    isPending: isTemplatesPending,
    isError: isTemplatesError,
    error: templatesError,
    refetch: refetchTemplates,
  } = useTemplates(workspaceSlug);
  const { data: members } = useWorkspaceMembers(workspaceSlug);
  const { data: labels } = useLabels(workspaceSlug);

  const canManage = Boolean(
    workspace && (workspace.role === "admin" || workspace.role === "owner"),
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<IssueTemplate | null>(null);

  function openCreateDialog() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEditDialog(template: IssueTemplate) {
    setEditing(template);
    setDialogOpen(true);
  }

  return (
    <div className="flex flex-col gap-6">
      {isWorkspacePending && <TemplatesPageSkeleton />}

      {isWorkspaceError && (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>
              {workspaceError instanceof Error
                ? workspaceError.message
                : "Failed to load workspace."}
            </span>
            <Button variant="outline" size="sm" onClick={() => refetchWorkspace()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {!isWorkspacePending && !isWorkspaceError && workspace && (
        <>
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="mr-auto -ml-2 text-muted-foreground"
              >
                <Link to={`/workspaces/${workspace.slug}`}>
                  <ArrowLeftIcon className="size-4" aria-hidden="true" />
                  Back to {workspace.name}
                </Link>
              </Button>
              <h1 className="font-heading text-2xl font-semibold tracking-tight">
                Templates
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <FileStackIcon className="size-3.5" aria-hidden="true" />
                {templates?.length ?? 0}{" "}
                {(templates?.length ?? 0) === 1 ? "template" : "templates"} in{" "}
                {workspace.name}
              </p>
            </div>
            {canManage && (
              <Button variant="pill" size="lg" onClick={openCreateDialog}>
                <PlusIcon aria-hidden="true" />
                New template
              </Button>
            )}
          </header>

          {isTemplatesError && (
            <Alert variant="destructive">
              <AlertCircleIcon aria-hidden="true" />
              <AlertDescription className="flex items-center justify-between gap-3">
                <span>
                  {templatesError instanceof Error
                    ? templatesError.message
                    : "Failed to load templates."}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetchTemplates()}
                >
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {!isTemplatesError && isTemplatesPending && <TemplatesGridSkeleton />}

          {!isTemplatesError &&
            !isTemplatesPending &&
            (templates?.length ?? 0) === 0 && (
              <Card>
                <CardContent className="p-0">
                  <Empty>
                    <EmptyMedia variant="icon">
                      <FileStackIcon aria-hidden="true" />
                    </EmptyMedia>
                    <EmptyContent>
                      <EmptyHeader>
                        <EmptyTitle>No templates yet</EmptyTitle>
                        <EmptyDescription>
                          {canManage
                            ? "Create a template to spin up issues with the same details, or schedule recurring work."
                            : "Templates haven't been set up in this workspace yet."}
                        </EmptyDescription>
                      </EmptyHeader>
                      {canManage && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={openCreateDialog}
                        >
                          <PlusIcon aria-hidden="true" />
                          Create your first template
                        </Button>
                      )}
                    </EmptyContent>
                  </Empty>
                </CardContent>
              </Card>
            )}

          {!isTemplatesError &&
            !isTemplatesPending &&
            (templates?.length ?? 0) > 0 && (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {templates!.map((template) => (
                  <TemplateCard
                    key={template.id}
                    workspaceSlug={workspace.slug}
                    canManage={canManage}
                    template={template}
                    onEdit={() => openEditDialog(template)}
                  />
                ))}
              </ul>
            )}

          <TemplateDialog
            workspaceSlug={workspace.slug}
            template={editing}
            members={members}
            labels={labels}
            open={dialogOpen}
            onOpenChange={setDialogOpen}
          />
        </>
      )}
    </div>
  );
}

interface TemplateCardProps {
  workspaceSlug: string;
  canManage: boolean;
  template: IssueTemplate;
  onEdit: () => void;
}

function TemplateCard({
  workspaceSlug,
  canManage,
  template,
  onEdit,
}: TemplateCardProps) {
  const applyMutation = useApplyTemplate(workspaceSlug);
  const deleteMutation = useDeleteTemplate(workspaceSlug);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const applying =
    applyMutation.isPending && applyMutation.variables === template.id;
  const deleting =
    deleteMutation.isPending && deleteMutation.variables === template.id;

  async function handleApply() {
    try {
      await applyMutation.mutateAsync(template.id);
      toast.success("Issue created from template.");
    } catch (error) {
      toast.error(templateActionError(error));
    }
  }

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(template.id);
      toast.success("Template deleted.");
    } catch (error) {
      toast.error(templateActionError(error));
    }
  }

  return (
    <li>
      <Card className="h-full">
        <CardContent className="flex h-full flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{template.name}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {template.title}
              </p>
            </div>
            {canManage && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit ${template.name}`}
                onClick={onEdit}
              >
                <PencilIcon className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="rounded-full bg-canvas-soft px-2 py-0.5 text-muted-foreground capitalize">
              {template.priority === "none"
                ? "No priority"
                : `${template.priority} priority`}
            </span>
            {template.recurrence !== "none" && (
              <span
                className="rounded-full bg-canvas-soft px-2 py-0.5 text-muted-foreground"
                title={template.nextRunAt ?? undefined}
              >
                {recurrenceLabel(template.recurrence)}
              </span>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleApply()}
              disabled={applying}
            >
              {applying ? (
                <Spinner className="size-4" />
              ) : (
                <PlayIcon className="size-4" aria-hidden="true" />
              )}
              Apply
            </Button>
            {canManage && (
              <AlertDialog
                open={confirmDeleteOpen}
                onOpenChange={setConfirmDeleteOpen}
              >
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Delete ${template.name}`}
                    disabled={deleting}
                  >
                    {deleting ? (
                      <Spinner className="size-4" />
                    ) : (
                      <Trash2Icon className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent size="sm">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this template?</AlertDialogTitle>
                    <AlertDialogDescription>
                      &ldquo;{template.name}&rdquo; will be removed. Issues that
                      were already created from it are kept.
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
            )}
          </div>
        </CardContent>
      </Card>
    </li>
  );
}

function recurrenceLabel(recurrence: RecurrenceFrequency): string {
  switch (recurrence) {
    case "daily":
      return "Every day";
    case "weekly":
      return "Every week";
    case "monthly":
      return "Every month";
    default:
      return recurrence;
  }
}

function templateActionError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "You don't have permission to do that.";
    }
    if (error.status === 404) {
      return "This template no longer exists.";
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

function TemplatesPageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
      </header>
      <TemplatesGridSkeleton />
    </div>
  );
}

function TemplatesGridSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <Skeleton key={index} className="h-28" />
      ))}
    </div>
  );
}
