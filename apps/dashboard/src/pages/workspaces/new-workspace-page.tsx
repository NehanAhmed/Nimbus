import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { workspaceSchema } from "@nimbus/types/schemas/workspace.js";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { ArrowLeftIcon } from "lucide-react";
import { ApiError } from "../../lib/api";
import { useCreateWorkspace } from "../../features/workspaces/queries/use-create-workspace";

export function NewWorkspacePage() {
  const navigate = useNavigate();
  const createWorkspaceMutation = useCreateWorkspace();

  const [name, setName] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const isSubmitting = createWorkspaceMutation.isPending;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = workspaceSchema.safeParse({ name });
    if (!parsed.success) {
      setFieldError(parsed.error.flatten().fieldErrors.name?.[0]);
      return;
    }

    setFieldError(undefined);

    try {
      const workspace = await createWorkspaceMutation.mutateAsync(parsed.data.name);
      toast.success("Workspace created.");
      navigate(`/workspaces/${workspace.slug}`, { replace: true });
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
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="mr-auto -ml-2 text-muted-foreground"
        >
          <Link to="/">
            <ArrowLeftIcon className="size-4" aria-hidden="true" />
            Back to dashboard
          </Link>
        </Button>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          New workspace
        </h1>
        <p className="text-sm text-muted-foreground">
          Workspaces group the issues and boards your team works on together.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Workspace name</CardTitle>
          <CardDescription>
            Pick a name your team will recognize. You can change it later.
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
                autoFocus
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
              disabled={isSubmitting}
            >
              {isSubmitting && <Spinner className="size-4" />}
              Create workspace
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
