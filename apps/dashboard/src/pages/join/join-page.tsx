import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { joinWorkspaceSchema } from "@nimbus/types/schemas/workspace.js";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  Link2Icon,
  ShieldAlertIcon,
} from "lucide-react";
import { ApiError } from "../../lib/api";
import { joinWorkspace } from "../../features/workspaces/api/join-api";
import { refreshWorkspaceList } from "../../features/workspaces/queries/refresh-workspaces";

/**
 * `POST /workspace/join` consumer. Reads the invite `inviteId` + `token` from
 * the query string and accepts the invite as soon as the page mounts, then
 * bounces to the joined workspace. Invalid, expired, or already-joined invites
 * render a dedicated message instead.
 *
 * The request is fired directly (not via a React Query mutation): firing a
 * mutation from a mount effect is exactly the pattern that gets stuck in
 * `pending` under StrictMode (TanStack Query #5341 / #8512), because the ref
 * guard that stops the double-fire also detaches the observer the mutation
 * state lives on. Local state avoids that entirely.
 */
type JoinStatus = "idle" | "pending" | "success" | "error";

export function JoinPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const attemptedRef = useRef(false);
  const [status, setStatus] = useState<JoinStatus>("idle");
  const [error, setError] = useState<unknown>(null);

  const parsed = joinWorkspaceSchema.safeParse({
    inviteId: searchParams.get("inviteId"),
    token: searchParams.get("token"),
  });

  useEffect(() => {
    if (!parsed.success || attemptedRef.current) {
      return;
    }
    attemptedRef.current = true;
    setStatus("pending");
    joinWorkspace(parsed.data)
      .then(async (membership) => {
        setStatus("success");
        toast.success("You've joined the workspace.");
        let destination = "/";
        try {
          // Force a fresh list (bypassing the 60s staleTime) so the joined
          // workspace's slug is resolved and the shared cache the sidebar and
          // team switcher read reflects the new membership immediately.
          const workspaces = await refreshWorkspaceList(queryClient);
          const joined = workspaces?.find(
            (workspace) => workspace.id === membership.workspaceId,
          );
          if (joined) destination = `/workspaces/${joined.slug}`;
        } catch {
          // Workspace list fetch failed; fall back to the dashboard, which
          // refetches the list on mount.
        }
        navigate(destination, { replace: true });
      })
      .catch((err: unknown) => {
        setStatus("error");
        setError(err);
      });
    // Fire once per page load; StrictMode double-mount is guarded by the ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  let content: ReactNode;

  if (!parsed.success) {
    content = <InvalidLinkCard />;
  } else if (status === "pending") {
    content = (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
          <Spinner className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Joining workspace&hellip;
          </p>
        </CardContent>
      </Card>
    );
  } else if (status === "success") {
    content = (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
          <CheckCircle2Icon
            className="size-8 text-primary"
            aria-hidden="true"
          />
          <p className="font-heading text-lg font-semibold tracking-tight">
            Invite accepted
          </p>
          <p className="text-sm text-muted-foreground">
            Taking you to your new workspace&hellip;
          </p>
        </CardContent>
      </Card>
    );
  } else if (status === "error") {
    content = <JoinErrorCard error={error} />;
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-6">
      {content}
    </div>
  );
}

function InvalidLinkCard() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
        <Link2Icon className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-heading text-lg font-semibold tracking-tight">
          Invalid invite link
        </p>
        <p className="text-sm text-muted-foreground">
          This link is missing the invite details. Ask the person who invited
          you to send it again.
        </p>
        <Button asChild variant="outline">
          <Link to="/">Go to dashboard</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function JoinErrorCard({ error }: { error: unknown }) {
  const status = error instanceof ApiError ? error.status : undefined;

  let title = "Couldn't join workspace";
  let description =
    "Something went wrong while accepting this invite. Please try again.";

  if (status === 404) {
    title = "Invite not found";
    description = "This invite no longer exists or was revoked.";
  } else if (status === 401) {
    title = "Invalid invite";
    description = "This invite link is invalid. Ask the sender for a new one.";
  } else if (status === 410) {
    title = "Invite expired";
    description = "This invite has expired. Ask the sender for a new link.";
  } else if (status === 409) {
    title = "Already a member";
    description = "You're already a member of this workspace.";
  }

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
        {status === 409 ? (
          <ShieldAlertIcon className="size-8 text-muted-foreground" aria-hidden="true" />
        ) : (
          <AlertCircleIcon className="size-8 text-muted-foreground" aria-hidden="true" />
        )}
        <p className="font-heading text-lg font-semibold tracking-tight">
          {title}
        </p>
        <p className="text-sm text-muted-foreground">{description}</p>
        <Button asChild variant="outline">
          <Link to="/">Go to dashboard</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
