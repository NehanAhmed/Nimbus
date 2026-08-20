import { useQuery } from "@tanstack/react-query";
import { fetchWorkspaceAnalytics } from "../api/analytics-api";
import { analyticsQueryKeys } from "./query-keys";

/** `useQuery` wrapper for a workspace's analytics, keyed by slug. */
export function useWorkspaceAnalytics(workspaceSlug: string | undefined) {
  return useQuery({
    queryKey: analyticsQueryKeys.detail(workspaceSlug ?? ""),
    queryFn: () => fetchWorkspaceAnalytics(workspaceSlug!),
    enabled: Boolean(workspaceSlug),
  });
}
