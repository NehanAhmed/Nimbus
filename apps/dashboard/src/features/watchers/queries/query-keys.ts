export const watcherQueryKeys = {
  /** An issue's watcher list + the current member's watch status. */
  list: (workspaceSlug: string, issueId: string) =>
    ["workspaces", workspaceSlug, "issues", issueId, "watchers"] as const,
};