import type { QueryClient } from "@tanstack/react-query";
import { fetchWorkspaces, type WorkspaceSummary } from "../api/workspaces-api";
import { workspaceQueryKeys } from "./query-keys";

/**
 * Fetches the current user's workspace list, bypassing the default 60s
 * `staleTime` so a just-joined workspace is guaranteed to be reflected. The
 * shared list cache is what the sidebar, team switcher, realtime provider, and
 * landing redirect all read, so a stale `fetchQuery` here is exactly why a
 * user could join a workspace and still be dropped back on the "create
 * workspace" page.
 */
export async function refreshWorkspaceList(
  queryClient: QueryClient,
): Promise<WorkspaceSummary[]> {
  return queryClient.fetchQuery({
    queryKey: workspaceQueryKeys.list,
    queryFn: fetchWorkspaces,
    staleTime: 0,
  });
}