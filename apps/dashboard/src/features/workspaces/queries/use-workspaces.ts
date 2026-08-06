import { useQuery } from "@tanstack/react-query";
import { fetchWorkspaces } from "../api/workspaces-api";

export const workspacesQueryKeys = {
  all: ["workspaces"] as const,
};

export function useWorkspaces() {
  return useQuery({
    queryKey: workspacesQueryKeys.all,
    queryFn: fetchWorkspaces,
  });
}
