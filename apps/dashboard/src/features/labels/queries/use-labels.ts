import { useQuery } from "@tanstack/react-query";
import { fetchWorkspaceLabels } from "../api/labels-api";
import { labelQueryKeys } from "./query-keys";

/** `useQuery` wrapper for a workspace's label list, keyed by slug. */
export function useLabels(workspaceSlug: string | undefined) {
  return useQuery({
    queryKey: labelQueryKeys.list(workspaceSlug ?? ""),
    queryFn: () => fetchWorkspaceLabels(workspaceSlug!),
    enabled: Boolean(workspaceSlug),
  });
}
