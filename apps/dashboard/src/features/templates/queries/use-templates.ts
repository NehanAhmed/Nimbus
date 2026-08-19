import { useQuery } from "@tanstack/react-query";
import { fetchWorkspaceTemplates } from "../api/templates-api";
import { templateQueryKeys } from "./query-keys";

/** `useQuery` wrapper for a workspace's template list, keyed by slug. */
export function useTemplates(workspaceSlug: string | undefined) {
  return useQuery({
    queryKey: templateQueryKeys.list(workspaceSlug ?? ""),
    queryFn: () => fetchWorkspaceTemplates(workspaceSlug!),
    enabled: Boolean(workspaceSlug),
  });
}