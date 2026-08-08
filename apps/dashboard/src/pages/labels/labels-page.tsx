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
  PencilIcon,
  PlusIcon,
  TagIcon,
  Trash2Icon,
} from "lucide-react";
import { ApiError } from "../../lib/api";
import type { WorkspaceLabel } from "../../features/labels/api/labels-api";
import { useDeleteLabel } from "../../features/labels/queries/use-delete-label";
import { useLabels } from "../../features/labels/queries/use-labels";
import { useWorkspace } from "../../features/workspaces/queries/use-workspace";
import { LabelDialog } from "./label-dialog";

/**
 * `GET /workspace/:ref/labels` management page. Readable by every member;
 * create/edit/delete actions are offered only to admins and owners (the
 * backend enforces the same guard on the write endpoints).
 */
export function LabelsPage() {
  const { workspaceSlug } = useParams();
  const {
    data: workspace,
    isPending: isWorkspacePending,
    isError: isWorkspaceError,
    error: workspaceError,
    refetch: refetchWorkspace,
  } = useWorkspace(workspaceSlug);
  const {
    data: labels,
    isPending: isLabelsPending,
    isError: isLabelsError,
    error: labelsError,
    refetch: refetchLabels,
  } = useLabels(workspaceSlug);

  const canManage = Boolean(
    workspace && (workspace.role === "admin" || workspace.role === "owner"),
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<WorkspaceLabel | null>(null);

  function openCreateDialog() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEditDialog(label: WorkspaceLabel) {
    setEditing(label);
    setDialogOpen(true);
  }

  return (
    <div className="flex flex-col gap-6">
      {isWorkspacePending && <LabelsPageSkeleton />}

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
                Labels
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <TagIcon className="size-3.5" aria-hidden="true" />
                {labels?.length ?? 0}{" "}
                {(labels?.length ?? 0) === 1 ? "label" : "labels"} across{" "}
                {workspace.name}
              </p>
            </div>
            {canManage && (
              <Button variant="pill" size="lg" onClick={openCreateDialog}>
                <PlusIcon aria-hidden="true" />
                New label
              </Button>
            )}
          </header>

          {isLabelsError && (
            <Alert variant="destructive">
              <AlertCircleIcon aria-hidden="true" />
              <AlertDescription className="flex items-center justify-between gap-3">
                <span>
                  {labelsError instanceof Error
                    ? labelsError.message
                    : "Failed to load labels."}
                </span>
                <Button variant="outline" size="sm" onClick={() => refetchLabels()}>
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {!isLabelsError && isLabelsPending && <LabelsGridSkeleton />}

          {!isLabelsError && !isLabelsPending && (labels?.length ?? 0) === 0 && (
            <Card>
              <CardContent className="p-0">
                <Empty>
                  <EmptyMedia variant="icon">
                    <TagIcon aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyContent>
                    <EmptyHeader>
                      <EmptyTitle>No labels yet</EmptyTitle>
                      <EmptyDescription>
                        {canManage
                          ? "Create a label to color-code issues on the board."
                          : "Labels haven't been set up in this workspace yet."}
                      </EmptyDescription>
                    </EmptyHeader>
                    {canManage && (
                      <Button variant="outline" size="sm" onClick={openCreateDialog}>
                        <PlusIcon aria-hidden="true" />
                        Create your first label
                      </Button>
                    )}
                  </EmptyContent>
                </Empty>
              </CardContent>
            </Card>
          )}

          {!isLabelsError && !isLabelsPending && (labels?.length ?? 0) > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {labels!.map((label) => (
                <LabelCard
                  key={label.id}
                  workspaceSlug={workspace.slug}
                  canManage={canManage}
                  label={label}
                  onEdit={() => openEditDialog(label)}
                />
              ))}
            </ul>
          )}

          <LabelDialog
            workspaceSlug={workspace.slug}
            label={editing}
            open={dialogOpen}
            onOpenChange={setDialogOpen}
          />
        </>
      )}
    </div>
  );
}

interface LabelCardProps {
  workspaceSlug: string;
  canManage: boolean;
  label: WorkspaceLabel;
  onEdit: () => void;
}

function LabelCard({
  workspaceSlug,
  canManage,
  label,
  onEdit,
}: LabelCardProps) {
  const deleteMutation = useDeleteLabel();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const deleting =
    deleteMutation.isPending && deleteMutation.variables?.labelId === label.id;

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync({
        workspaceSlug,
        labelId: label.id,
      });
      toast.success("Label deleted.");
    } catch (error) {
      toast.error(labelActionError(error));
    }
  }

  return (
    <li>
      <Card className="h-full">
        <CardContent className="flex items-center gap-3 p-4">
          <span
            className="size-3 shrink-0 rounded-full"
            style={{ backgroundColor: label.color }}
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {label.name}
          </span>
          {canManage && (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit ${label.name}`}
                onClick={onEdit}
              >
                <PencilIcon className="size-4" aria-hidden="true" />
              </Button>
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
                    aria-label={`Delete ${label.name}`}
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
                    <AlertDialogTitle>Delete this label?</AlertDialogTitle>
                    <AlertDialogDescription>
                      &ldquo;{label.name}&rdquo; will be removed from every issue
                      that uses it. Issues themselves are kept.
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
          )}
        </CardContent>
      </Card>
    </li>
  );
}

function labelActionError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "You don't have permission to do that.";
    }
    if (error.status === 404) {
      return "This label no longer exists.";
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

function LabelsPageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
      </header>
      <LabelsGridSkeleton />
    </div>
  );
}

function LabelsGridSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <Skeleton key={index} className="h-16" />
      ))}
    </div>
  );
}
