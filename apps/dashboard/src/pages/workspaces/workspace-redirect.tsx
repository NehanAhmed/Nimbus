import { Navigate } from "react-router";
import { Spinner } from "@/components/ui/spinner";
import { useWorkspaces } from "../../features/workspaces/queries/use-workspaces";

/**
 * Index route for the app shell. There is no dashboard page — visitors land
 * straight on their first workspace's board, or the workspace creation flow
 * when they have none.
 */
export function WorkspaceRedirect() {
  const { data: workspaces, isPending } = useWorkspaces();

  if (isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner className="size-6 text-muted-foreground" />
      </div>
    );
  }

  const slug = workspaces?.[0]?.slug;
  return (
    <Navigate to={slug ? `/workspaces/${slug}` : "/workspaces/new"} replace />
  );
}
