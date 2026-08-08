import { useMemo } from "react";
import { useLocation } from "react-router";
import { useWorkspaces } from "./use-workspaces";

/**
 * Resolves the workspace that is "active" for the current route: the
 * workspace whose slug appears in the URL, falling back to the user's first
 * workspace so workspace-scoped links keep working outside of workspace
 * routes (e.g. the dashboard or profile page).
 */
export function useActiveWorkspace() {
  const { pathname } = useLocation();
  const { data: workspaces } = useWorkspaces();

  return useMemo(() => {
    const slug = pathname.match(/^\/workspaces\/([^/]+)/)?.[1];
    return (
      workspaces?.find((workspace) => workspace.slug === slug) ??
      workspaces?.[0]
    );
  }, [pathname, workspaces]);
}
