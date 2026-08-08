import { useQuery } from "@tanstack/react-query";
import { fetchWorkspaceInvites } from "../api/invites-api";
import { workspaceQueryKeys } from "./query-keys";

/** `useQuery` wrapper for a workspace's pending invites, keyed by slug. */
export function useWorkspaceInvites(workspaceSlug: string | undefined) {
  return useQuery({
    queryKey: workspaceQueryKeys.invites(workspaceSlug ?? ""),
    queryFn: () => fetchWorkspaceInvites(workspaceSlug!),
    enabled: Boolean(workspaceSlug),
  });
}
