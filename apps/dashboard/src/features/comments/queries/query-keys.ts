export const commentQueryKeys = {
  /** An issue's comment thread; holds `Paginated<IssueComment>`. */
  list: (workspaceSlug: string, issueId: string) =>
    ["workspaces", workspaceSlug, "issues", issueId, "comments"] as const,
};