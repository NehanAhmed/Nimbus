import { useQuery } from "@tanstack/react-query";
import { fetchWorkspaceMembers } from "../api/members-api";
import { workspaceQueryKeys } from "./query-keys";

/** `useQuery` wrapper for a workspace's member list, keyed by slug. */
export function useWorkspaceMembers(workspaceSlug: string | undefined) {
  return useQuery({
    queryKey: workspaceQueryKeys.members(workspaceSlug ?? ""),
    queryFn: () => fetchWorkspaceMembers(workspaceSlug!),
    enabled: Boolean(workspaceSlug),
  });
}
