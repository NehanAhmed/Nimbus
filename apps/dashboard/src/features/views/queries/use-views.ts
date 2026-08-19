import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createView,
  deleteView,
  fetchViews,
  updateView,
  type CreateViewInput,
  type UpdateViewInput,
} from "../api/views-api";
import { viewQueryKeys } from "./query-keys";

/** `useQuery` wrapper for a workspace's saved views. */
export function useViews(workspaceSlug: string | undefined) {
  return useQuery({
    queryKey: viewQueryKeys.list(workspaceSlug ?? ""),
    queryFn: () => fetchViews(workspaceSlug!),
    enabled: Boolean(workspaceSlug),
  });
}

/** `useMutation` wrapper for creating a saved view. */
export function useCreateView(workspaceSlug: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateViewInput) => createView(workspaceSlug!, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: viewQueryKeys.list(workspaceSlug!),
      });
    },
  });
}

/** `useMutation` wrapper for updating a saved view. */
export function useUpdateView(workspaceSlug: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ viewId, input }: { viewId: string; input: UpdateViewInput }) =>
      updateView(workspaceSlug!, viewId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: viewQueryKeys.list(workspaceSlug!),
      });
    },
  });
}

/** `useMutation` wrapper for deleting a saved view. */
export function useDeleteView(workspaceSlug: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (viewId: string) => deleteView(workspaceSlug!, viewId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: viewQueryKeys.list(workspaceSlug!),
      });
    },
  });
}