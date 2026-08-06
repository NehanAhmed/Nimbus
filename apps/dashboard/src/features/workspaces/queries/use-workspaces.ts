import { useQuery } from "@tanstack/react-query";
import { fetchWorkspaces } from "../api/workspaces-api";
import { workspaceQueryKeys } from "./query-keys";

/** `useQuery` wrapper for the current user's workspace list. */
export function useWorkspaces() {
  return useQuery({
    queryKey: workspaceQueryKeys.list,
    queryFn: fetchWorkspaces,
  });
}
