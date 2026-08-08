import { useQuery } from "@tanstack/react-query";
import { fetchIssue } from "../api/issues-api";
import { issueQueryKeys } from "./query-keys";

/** `useQuery` wrapper for a single issue's detail view, keyed by slug + id. */
export function useIssue(
  workspaceSlug: string | undefined,
  issueId: string | undefined,
) {
  return useQuery({
    queryKey: issueQueryKeys.detail(workspaceSlug ?? "", issueId ?? ""),
    queryFn: () => fetchIssue(workspaceSlug!, issueId!),
    enabled: Boolean(workspaceSlug && issueId),
  });
}
