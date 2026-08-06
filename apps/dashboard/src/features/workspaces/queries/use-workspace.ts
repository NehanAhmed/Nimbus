import { useQuery } from "@tanstack/react-query";
import { fetchWorkspace } from "../api/workspaces-api";
import { workspaceQueryKeys } from "./query-keys";

/** `useQuery` wrapper for a single workspace's detail view, keyed by slug. */
export function useWorkspace(workspaceSlug: string | undefined) {
  return useQuery({
    queryKey: workspaceQueryKeys.detail(workspaceSlug ?? ""),
    queryFn: () => fetchWorkspace(workspaceSlug!),
    enabled: Boolean(workspaceSlug),
  });
}
