import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createIssueLink,
  deleteIssueLink,
  fetchIssueLinks,
  type CreateIssueLinkInput,
} from "../api/links-api";
import { issueQueryKeys } from "./query-keys";

/** `useQuery` wrapper for an issue's grouped dependency links. */
export function useIssueLinks(
  workspaceSlug: string | undefined,
  issueId: string | undefined,
) {
  return useQuery({
    queryKey: issueQueryKeys.links(workspaceSlug ?? "", issueId ?? ""),
    queryFn: () => fetchIssueLinks(workspaceSlug!, issueId!),
    enabled: Boolean(workspaceSlug && issueId),
  });
}

/** `useMutation` wrapper for creating a link; invalidates both issues' link caches. */
export function useCreateIssueLink(workspaceSlug: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      issueId,
      input,
    }: {
      issueId: string;
      input: CreateIssueLinkInput;
    }) => createIssueLink(workspaceSlug!, issueId, input),
    onSuccess: (_data, variables) => {
      const keys = [issueQueryKeys.links(workspaceSlug!, variables.issueId)];
      if (variables.input.targetIssueId) {
        keys.push(issueQueryKeys.links(workspaceSlug!, variables.input.targetIssueId));
      }
      for (const key of keys) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
}

/** `useMutation` wrapper for removing a link. */
export function useDeleteIssueLink(workspaceSlug: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      issueId,
      linkId,
    }: {
      issueId: string;
      linkId: string;
    }) => deleteIssueLink(workspaceSlug!, issueId, linkId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: issueQueryKeys.links(workspaceSlug!, variables.issueId),
      });
    },
  });
}