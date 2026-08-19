import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { workspaceSchema } from "@nimbus/types/schemas/workspace.js";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ShieldAlertIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";
import { ApiError } from "../../lib/api";
import { useDeleteWorkspace } from "../../features/workspaces/queries/use-delete-workspace";
import { useUpdateWorkspace } from "../../features/workspaces/queries/use-update-workspace";
import { useWorkspace } from "../../features/workspaces/queries/use-workspace";
import { WorkspaceAuditLog } from "../../features/workspaces/components/workspace-audit-log";

export function WorkspaceSettingsPage() {
  const { workspaceSlug } = useParams();
  const { data: workspace, isPending, isError, error, refetch } = useWorkspace(
    workspaceSlug,
  );

  return (
    <div className="flex flex-col gap-6">
      {isPending && <WorkspaceSettingsSkeleton />}

      {isError && (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>
              {error instanceof Error ? error.message : "Failed to load workspace."}
            </span>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {!isPending && !isError && workspace && (
        <>
          <header className="flex flex-col gap-1">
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
              Workspace settings
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage this workspace&apos;s name and data.
            </p>
          </header>

          <div className="flex flex-col gap-6">
            {workspace.role === "admin" || workspace.role === "owner" ? (
              <RenameWorkspaceForm
                workspaceSlug={workspace.slug}
                name={workspace.name}
              />
            ) : (
              <Alert variant="default">
                <UsersIcon aria-hidden="true" />
                <AlertTitle>Member access</AlertTitle>
                <AlertDescription>
                  Only admins can change this workspace&apos;s settings. Ask an
                  admin for help.
                </AlertDescription>
              </Alert>
            )}

            {(workspace.role === "admin" || workspace.role === "owner") && (
              <WorkspaceAuditLog workspaceSlug={workspace.slug} />
            )}

            {workspace.role === "owner" && (
              <DeleteWorkspaceCard workspaceSlug={workspace.slug} name={workspace.name} />
            )}
          </div>
        </>
      )}
    </div>
  );
}

interface RenameWorkspaceFormProps {
  workspaceSlug: string;
  name: string;
}

function RenameWorkspaceForm({ workspaceSlug, name: initialName }: RenameWorkspaceFormProps) {
  const navigate = useNavigate();
  const updateWorkspaceMutation = useUpdateWorkspace();

  const [name, setName] = useState(initialName);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const isSubmitting = updateWorkspaceMutation.isPending;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = workspaceSchema.safeParse({ name });
    if (!parsed.success) {
      setFieldError(parsed.error.flatten().fieldErrors.name?.[0]);
      return;
    }

    if (parsed.data.name === initialName) {
      return;
    }

    setFieldError(undefined);

    try {
      const updated = await updateWorkspaceMutation.mutateAsync({
        workspaceSlug,
        name: parsed.data.name,
      });
      toast.success("Workspace updated.");
      // Renaming regenerates the slug, so point the URL at the new one.
      navigate(`/workspaces/${updated.slug}/settings`, { replace: true });
    } catch (error) {
      handleSubmitError(error);
    }
  }

  function handleSubmitError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.status === 409) {
        setFormError("That workspace name is already in use.");
        return;
      }
      if (error.status === 429) {
        setFormError("Too many requests. Please try again in a minute.");
        return;
      }
      if (error.status === 400) {
        setFieldError(error.fieldError("name"));
        return;
      }
    }
    setFormError("Something went wrong. Please try again.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Workspace name</CardTitle>
        <CardDescription>
          The name and its slug update everywhere your team sees them.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          {formError && (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="workspace-name">Name</Label>
            <Input
              id="workspace-name"
              type="text"
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? "workspace-name-error" : undefined}
            />
            {fieldError && (
              <p id="workspace-name-error" className="text-sm text-destructive">
                {fieldError}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="pill"
            size="lg"
            disabled={isSubmitting || name.trim() === initialName}
          >
            {isSubmitting && <Spinner className="size-4" />}
            Save changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

interface DeleteWorkspaceCardProps {
  workspaceSlug: string;
  name: string;
}

function DeleteWorkspaceCard({ workspaceSlug, name }: DeleteWorkspaceCardProps) {
  const navigate = useNavigate();
  const deleteWorkspaceMutation = useDeleteWorkspace();

  const [acknowledged, setAcknowledged] = useState(false);
  const [typedName, setTypedName] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const isSubmitting = deleteWorkspaceMutation.isPending;
  const canDelete = acknowledged && typedName === name;

  async function handleDelete() {
    if (!canDelete || isSubmitting) return;
    setFormError(null);

    try {
      await deleteWorkspaceMutation.mutateAsync(workspaceSlug);
      toast.success("Workspace deleted.");
      navigate("/", { replace: true });
    } catch (error) {
      handleDeleteError(error);
    }
  }

  function handleDeleteError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.status === 429) {
        setFormError("Too many requests. Please try again in a minute.");
        return;
      }
      if (error.status === 404) {
        setFormError("This workspace no longer exists.");
        return;
      }
    }
    setFormError("Something went wrong. Please try again.");
  }

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <Trash2Icon className="size-4" aria-hidden="true" />
          Delete workspace
        </CardTitle>
        <CardDescription>
          Permanently delete this workspace. This action cannot be undone.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <Alert variant="destructive">
          <ShieldAlertIcon aria-hidden="true" />
          <AlertDescription>
            Deleting <strong>{name}</strong> will permanently remove every issue,
            label, board, and activity record in it. Members will lose access
            immediately and this cannot be reversed.
          </AlertDescription>
        </Alert>

        <label className="flex items-start gap-2 text-sm">
          <Checkbox
            checked={acknowledged}
            onCheckedChange={(checked) => setAcknowledged(checked === true)}
            className="mt-0.5"
          />
          <span>
            I understand that deleting this workspace is permanent and removes
            all of its data.
          </span>
        </label>

        {acknowledged && (
          <div className="flex flex-col gap-4">
            {formError && (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <div className="flex flex-col gap-2">
              <Label htmlFor="workspace-delete-confirm">
                Type <strong>{name}</strong> to confirm
              </Label>
              <Input
                id="workspace-delete-confirm"
                type="text"
                autoComplete="off"
                value={typedName}
                onChange={(event) => setTypedName(event.target.value)}
                aria-invalid={Boolean(typedName) && typedName !== name}
              />
            </div>

            <Button
              type="button"
              variant="destructive"
              size="lg"
              onClick={handleDelete}
              disabled={!canDelete || isSubmitting}
            >
              {isSubmitting && <Spinner className="size-4" />}
              Delete workspace
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function WorkspaceSettingsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-72" />
      </header>
      <Card>
        <CardContent>
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}
