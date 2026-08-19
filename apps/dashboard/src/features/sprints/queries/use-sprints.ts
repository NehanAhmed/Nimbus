import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "../../../lib/api";
import {
  addIssuesToSprint,
  createSprint,
  deleteSprint,
  fetchSprints,
  removeIssuesFromSprint,
  updateSprint,
  type CreateSprintInput,
  type UpdateSprintInput,
} from "../api/sprints-api";
import { sprintQueryKeys } from "./query-keys";

/** `useQuery` wrapper for a workspace's sprint list. */
export function useSprints(workspaceSlug: string | undefined) {
  return useQuery({
    queryKey: sprintQueryKeys.list(workspaceSlug ?? ""),
    queryFn: () => fetchSprints(workspaceSlug!),
    enabled: Boolean(workspaceSlug),
  });
}

function sprintErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return "You don't have permission to do that.";
    if (error.status === 404) return "That sprint no longer exists.";
    if (error.status === 429) {
      return "Too many requests. Please try again in a minute.";
    }
  }
  return fallback;
}

/** Invalidates a workspace's sprint + issue caches after a membership change. */
function invalidateAfterMembershipChange(
  queryClient: ReturnType<typeof useQueryClient>,
  workspaceSlug: string,
): void {
  queryClient.invalidateQueries({ queryKey: sprintQueryKeys.list(workspaceSlug) });
  queryClient.invalidateQueries({
    queryKey: ["workspaces", workspaceSlug, "issues"],
  });
}

/** `POST /workspace/:ref/sprints` — creates a sprint. */
export function useCreateSprint() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      workspaceSlug,
      input,
    }: {
      workspaceSlug: string;
      input: CreateSprintInput;
    }) => createSprint(workspaceSlug, input),
    onSuccess: (_data, { workspaceSlug }) => {
      queryClient.invalidateQueries({
        queryKey: sprintQueryKeys.list(workspaceSlug),
      });
    },
    onError: (error) =>
      toast.error(sprintErrorMessage(error, "Couldn't create the sprint.")),
  });
}

/** `PATCH /workspace/:ref/sprints/:sprintId` — updates a sprint. */
export function useUpdateSprint() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      workspaceSlug,
      sprintId,
      input,
    }: {
      workspaceSlug: string;
      sprintId: string;
      input: UpdateSprintInput;
    }) => updateSprint(workspaceSlug, sprintId, input),
    onSuccess: (_data, { workspaceSlug }) => {
      queryClient.invalidateQueries({
        queryKey: sprintQueryKeys.list(workspaceSlug),
      });
    },
    onError: (error) =>
      toast.error(sprintErrorMessage(error, "Couldn't update the sprint.")),
  });
}

/** `DELETE /workspace/:ref/sprints/:sprintId` — deletes a sprint. */
export function useDeleteSprint() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      workspaceSlug,
      sprintId,
    }: {
      workspaceSlug: string;
      sprintId: string;
    }) => deleteSprint(workspaceSlug, sprintId),
    onSuccess: (_data, { workspaceSlug }) => {
      queryClient.invalidateQueries({
        queryKey: sprintQueryKeys.list(workspaceSlug),
      });
      queryClient.invalidateQueries({
        queryKey: ["workspaces", workspaceSlug, "issues"],
      });
    },
    onError: (error) =>
      toast.error(sprintErrorMessage(error, "Couldn't delete the sprint.")),
  });
}

/** `POST .../sprints/:sprintId/issues` — moves issues into a sprint. */
export function useAddIssuesToSprint() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      workspaceSlug,
      sprintId,
      issueIds,
    }: {
      workspaceSlug: string;
      sprintId: string;
      issueIds: string[];
    }) => addIssuesToSprint(workspaceSlug, sprintId, issueIds),
    onSuccess: (_data, { workspaceSlug }) => {
      invalidateAfterMembershipChange(queryClient, workspaceSlug);
    },
    onError: (error) =>
      toast.error(
        sprintErrorMessage(error, "Couldn't add those issues to the sprint."),
      ),
  });
}

/** `DELETE .../sprints/:sprintId/issues` — moves issues back to backlog. */
export function useRemoveIssuesFromSprint() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      workspaceSlug,
      sprintId,
      issueIds,
    }: {
      workspaceSlug: string;
      sprintId: string;
      issueIds: string[];
    }) => removeIssuesFromSprint(workspaceSlug, sprintId, issueIds),
    onSuccess: (_data, { workspaceSlug }) => {
      invalidateAfterMembershipChange(queryClient, workspaceSlug);
    },
    onError: (error) =>
      toast.error(
        sprintErrorMessage(
          error,
          "Couldn't move those issues back to backlog.",
        ),
      ),
  });
}