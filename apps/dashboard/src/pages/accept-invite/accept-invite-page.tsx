import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import {
  acceptInviteSchema,
  joinWorkspaceSchema,
} from "@nimbus/types/schemas/workspace.js";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  EyeIcon,
  EyeOffIcon,
  Link2Icon,
  ShieldAlertIcon,
} from "lucide-react";
import { AuthLayout } from "../../components/auth/auth-layout";
import { useAuth } from "../../features/auth/auth-context";
import { fetchWorkspaces } from "../../features/workspaces/api/workspaces-api";
import { workspaceQueryKeys } from "../../features/workspaces/queries/query-keys";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../../lib/api";

interface FieldErrors {
  name?: string;
  password?: string;
  confirmPassword?: string;
}

/**
 * Completes an email workspace invite (the accept-invite link in the invite
 * email). The invitee sets a name + password; the API verifies their email,
 * joins them to the workspace, and establishes a session — so this page acts
 * like a combined register + join. Invalid/expired/consumed invites render a
 * dedicated card instead of the form.
 */
export function AcceptInvitePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { acceptInvite } = useAuth();
  const [searchParams] = useSearchParams();

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accepted, setAccepted] = useState(false);

  const parsedInvite = joinWorkspaceSchema.safeParse({
    inviteId: searchParams.get("inviteId"),
    token: searchParams.get("token"),
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!parsedInvite.success) {
      setFormError("This invite link is invalid.");
      return;
    }

    const parsed = acceptInviteSchema.safeParse({
      ...parsedInvite.data,
      name,
      password,
    });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        name: flattened.name?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    if (password !== confirmPassword) {
      setFieldErrors((previous) => ({
        ...previous,
        confirmPassword: "Passwords do not match.",
      }));
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const result = await acceptInvite(parsed.data);
      setAccepted(true);
      toast.success(`Welcome to Nimbus, ${result.user.name}!`);

      // Bounce to the joined workspace (fall back to the dashboard, which
      // refetches the workspace list on mount).
      let destination = "/";
      try {
        const workspaces = await queryClient.fetchQuery({
          queryKey: workspaceQueryKeys.list,
          queryFn: fetchWorkspaces,
        });
        const joined = workspaces?.find(
          (workspace) => workspace.id === result.membership.workspaceId,
        );
        if (joined) destination = `/workspaces/${joined.slug}`;
      } catch {
        // Workspace list fetch failed; the dashboard refetches on mount.
      }
      navigate(destination, { replace: true });
    } catch (error) {
      handleAcceptError(error);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleAcceptError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.status === 400) {
        // Two flavors: a link for an existing account (sign in + join link) or
        // a provisioned account that was meanwhile registered — both mean
        // "use the join flow instead", so the message from the API is shown.
        setFormError(error.message);
        return;
      }
      if (error.status === 404 || error.status === 410) {
        setFormError(
          "This invite is no longer valid or has expired. Ask the sender for a new one.",
        );
        return;
      }
      if (error.status === 401) {
        setFormError("This invite link is invalid.");
        return;
      }
      if (error.status === 409) {
        setFormError("You're already a member of this workspace.");
        return;
      }
      if (error.status === 429) {
        setFormError("Too many attempts. Please try again in a minute.");
        return;
      }
    }
    setFormError("Something went wrong. Please try again.");
  }

  if (!parsedInvite.success) {
    return <InvalidLinkCard />;
  }

  return (
    <AuthLayout
      title={accepted ? "You're in!" : "Accept your invite"}
      description={
        accepted
          ? "Taking you to your workspace…"
          : "Set your name and a password to join the workspace."
      }
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/auth/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      {accepted ? (
        <div className="flex flex-col items-center gap-4 py-2 text-center">
          <ShieldAlertIcon className="size-10 text-primary" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            Your account is set up and your workspace is waiting.
          </p>
        </div>
      ) : (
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
            <Label htmlFor="accept-name">Name</Label>
            <Input
              id="accept-name"
              type="text"
              autoComplete="name"
              placeholder="Alex Morgan"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "accept-name-error" : undefined}
            />
            {fieldErrors.name && (
              <p id="accept-name-error" className="text-sm text-destructive">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="accept-password">Password</Label>
            <div className="relative">
              <Input
                id="accept-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="pr-10"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? "accept-password-error" : undefined
                }
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground transition-colors hover:text-ink"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOffIcon className="size-4" aria-hidden="true" />
                ) : (
                  <EyeIcon className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="accept-password-error" className="text-sm text-destructive">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="accept-confirm-password">Confirm password</Label>
            <Input
              id="accept-confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword
                  ? "accept-confirm-password-error"
                  : undefined
              }
            />
            {fieldErrors.confirmPassword && (
              <p
                id="accept-confirm-password-error"
                className="text-sm text-destructive"
              >
                {fieldErrors.confirmPassword}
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
            Accept invite
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

function InvalidLinkCard() {
  return (
    <AuthLayout
      title="Invalid invite link"
      description="This link is missing the invite details."
    >
      <div className="flex flex-col items-center gap-3 py-2 text-center">
        <Link2Icon className="size-10 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">
          Ask the person who invited you to send the invite again.
        </p>
        <Button asChild variant="outline">
          <Link to="/">Go to dashboard</Link>
        </Button>
      </div>
    </AuthLayout>
  );
}